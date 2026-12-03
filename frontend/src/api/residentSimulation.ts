import * as THREE from "three";

export type Place = {
  kind: "room" | "facility";
  floor: number;
  x: number;
  z: number;
  status: string;
  occupied: number; // DB의 현재 입주 인원
};

type BlockFn = (
  parent: THREE.Object3D,
  size: [number, number, number],
  pos: [number, number, number],
  color: THREE.ColorRepresentation
) => unknown;

type Point = { x: number; z: number };

type Walker = {
  group: THREE.Group;
  arms: THREE.Group[];
  legs: THREE.Group[];
  role: "resident" | "staff";
  home?: Place; // 입주민의 자기 방
  floor: number;
  path: Point[]; // 앞으로 걸어갈 지점
  exitPath: Point[]; // 들어간 곳에서 나올 때 지점
  wait: number; // 남은 대기 시간(초)
  speed: number; // 초당 이동 거리
  step: number; // 걷기 동작 위상
  goingToLift: boolean;
};

const LIFT_X = -24;

const random = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const lane = () => random(-1.6, 1.6); // 복도 안에서 걷는 위치

// 객실/시설 안으로 들어가는 경로
const pathInto = (place: Place): Point[] => {
  const facing = place.z > 0 ? -1 : 1; // 입구가 복도를 향하는 방향
  const at = (lx: number, lz: number): Point => ({
    x: place.x + facing * lx,
    z: place.z + facing * lz,
  });

  const inside =
    place.kind === "room"
      ? [at(0, 4.2), at(0.2, 3.1), at(0.8, 2.4), at(0.8, random(-2.4, 0.2))]
      : [at(0, 3.5), at(random(-0.6, 0.6), random(1.7, 2.3))];

  return [{ x: inside[0].x, z: lane() }, ...inside];
};

// 엘리베이터까지 가는 경로
const pathToLift = (): Point[] => [
  { x: -20.8, z: lane() },
  { x: -20.8, z: 3.2 },
  { x: LIFT_X, z: 3.2 },
  { x: LIFT_X, z: 2.35 },
];

export function createResidentSimulation(options: {
  scene: THREE.Scene;
  block: BlockFn;
  floors: number[];
  floorGap: number;
  places: Place[];
}) {
  const { scene, block, floors, floorGap, places } = options;
  const walkers: Walker[] = [];

  const heightOf = (floor: number) => (floor - 1) * floorGap + 0.32;

  const createCharacter = (role: Walker["role"]) => {
    const group = new THREE.Group();
    const shirt =
      role === "staff"
        ? "#8eafd0"
        : pick(["#e9b47a", "#c99bbd", "#9dbd8a", "#d98f86"]);
    const pants = role === "staff" ? "#536d83" : pick(["#7e929f", "#8a7a6b"]);
    const hair =
      role === "staff" ? "#55463e" : pick(["#d8d5cf", "#aaa49c", "#88705b"]);
    const skin = pick(["#f0c5a4", "#edc19e"]);

    block(group, [0.65, 0.75, 0.38], [0, 1.12, 0], shirt);
    block(group, [0.2, 0.2, 0.2], [0, 1.58, 0], skin);
    block(group, [0.44, 0.44, 0.42], [0, 1.83, 0], skin);
    block(group, [0.47, 0.2, 0.44], [0, 2.08, -0.01], hair);
    block(group, [0.45, 0.12, 0.2], [0, 1.98, 0.15], hair);
    block(group, [0.07, 0.07, 0.05], [-0.11, 1.85, 0.215], "#493b35");
    block(group, [0.07, 0.07, 0.05], [0.11, 1.85, 0.215], "#493b35");

    const limb = (x: number, y: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, 0);
      group.add(pivot);
      return pivot;
    };

    const arms = [-0.39, 0.39].map((x) => {
      const arm = limb(x, 1.43);
      block(arm, [0.22, 0.62, 0.23], [0, -0.31, 0], shirt);
      block(arm, [0.23, 0.22, 0.24], [0, -0.66, 0], skin);
      return arm;
    });

    const legs = [-0.17, 0.17].map((x) => {
      const leg = limb(x, 0.78);
      block(leg, [0.25, 0.65, 0.27], [0, -0.32, 0], pants);
      block(leg, [0.3, 0.16, 0.36], [0, -0.7, 0.06], "#665b55");
      return leg;
    });

    scene.add(group);
    return { group, arms, legs };
  };

  const spawn = (role: Walker["role"], floor: number, home?: Place) => {
    const walker: Walker = {
      ...createCharacter(role),
      role,
      home,
      floor,
      path: [],
      exitPath: [],
      wait: random(0, 15), // 동시에 출발하지 않도록
      speed: role === "staff" ? random(2.2, 2.8) : random(1.2, 1.9),
      step: random(0, 6),
      goingToLift: false,
    };

    // 입주민은 자기 방 안에서, 직원은 복도에서 시작
    let start: Point = { x: random(-18, 16), z: lane() };
    if (home) {
      const route = pathInto(home);
      start = route[route.length - 1];
      walker.exitPath = route.slice(0, -1).reverse();
    }

    walker.group.position.set(start.x, heightOf(floor), start.z);
    walkers.push(walker);
  };

  // 다음 목적지 정하기
  const chooseNext = (walker: Walker) => {
    // 입주민은 자기 방과 운영 중인 시설, 직원은 모든 객실과 시설 방문
    const candidates = places.filter((place) => {
      if (place.floor !== walker.floor) return false;
      if (place.kind === "facility") return place.status === "정상 운영";
      return walker.role === "staff" || place === walker.home;
    });

    // 다른 층에 있는 입주민은 더 자주 돌아감
    const away = walker.home && walker.home.floor !== walker.floor;
    const liftChance = away ? 0.4 : 0.1;

    const roll = Math.random();
    let next: Point[];

    if (roll < liftChance && floors.length > 1) {
      next = pathToLift();
      walker.goingToLift = true;
    } else if (roll < 0.75 && candidates.length > 0) {
      next = pathInto(pick(candidates));
    } else {
      next = [{ x: random(-19, 16), z: lane() }]; // 복도 산책
    }

    // 지금 방 안에 있다면 먼저 문으로 나온 뒤 이동
    const isVisit = !walker.goingToLift && next.length > 1;
    walker.path = [...walker.exitPath, ...next];
    walker.exitPath = isVisit ? next.slice(0, -1).reverse() : [];
  };

  const arrive = (walker: Walker) => {
    if (walker.goingToLift) {
      // 엘리베이터 탑승: 잠시 사라졌다가 다른 층에서 등장
      walker.goingToLift = false;
      walker.group.visible = false;
      walker.floor =
        walker.home && walker.home.floor !== walker.floor
          ? walker.home.floor
          : pick(floors.filter((floor) => floor !== walker.floor));
      walker.group.position.y = heightOf(walker.floor);
      walker.exitPath = pathToLift().slice(0, -1).reverse();
      walker.wait = random(2, 5);
    } else if (walker.exitPath.length > 0) {
      walker.wait = random(4, 12); // 방/시설 안에서 머무르기
    } else {
      walker.wait = random(0.5, 4); // 잠깐 서 있기
    }
  };

  // 입주민: 객실마다 DB의 입주 인원만큼 생성
  places.forEach((place) => {
    if (place.kind !== "room") return;
    for (let i = 0; i < place.occupied; i++) {
      spawn("resident", place.floor, place);
    }
  });

  // 직원: DB 인원에 포함되지 않으므로 기본값 0
  const STAFF_PER_FLOOR = 0;
  floors.forEach((floor) => {
    for (let i = 0; i < STAFF_PER_FLOOR; i++) spawn("staff", floor);
  });

  const update = (delta: number) => {
    walkers.forEach((walker) => {
      const { group, arms, legs } = walker;
      let swing = 0;

      if (walker.wait > 0) {
        walker.wait -= delta;
      } else if (walker.path.length === 0) {
        group.visible = true;
        chooseNext(walker);
      } else {
        group.visible = true;

        const target = walker.path[0];
        const dx = target.x - group.position.x;
        const dz = target.z - group.position.z;
        const distance = Math.hypot(dx, dz);
        const move = walker.speed * delta;

        if (distance <= move) {
          group.position.x = target.x;
          group.position.z = target.z;
          walker.path.shift();
          if (walker.path.length === 0) arrive(walker);
        } else {
          group.position.x += (dx / distance) * move;
          group.position.z += (dz / distance) * move;

          // 진행 방향으로 부드럽게 회전
          const angle = Math.atan2(dx, dz) - group.rotation.y;
          group.rotation.y +=
            Math.atan2(Math.sin(angle), Math.cos(angle)) *
            Math.min(1, delta * 10);
        }

        walker.step += move * 4;
        swing = Math.sin(walker.step) * 0.45;
      }

      arms[0].rotation.x = swing;
      arms[1].rotation.x = -swing;
      legs[0].rotation.x = -swing * 0.85;
      legs[1].rotation.x = swing * 0.85;
    });
  };

  return { update };
}
