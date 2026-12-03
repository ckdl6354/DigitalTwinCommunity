import * as THREE from "three";

export type Place = {
  kind: "room" | "facility";
  floor: number;
  x: number;
  z: number;
  status: string;
  occupied: number;
};

type BlockFn = (
  parent: THREE.Object3D,
  size: [number, number, number],
  pos: [number, number, number],
  color: THREE.ColorRepresentation
) => unknown;

const SHIRT_COLORS = [
  "#e9b47a",
  "#c99bbd",
  "#8a9fbd",
  "#d98f86",
  "#91b8a5",
];

const PANTS_COLORS = [
  "#7e929f",
  "#8a7a6b",
  "#7885a2",
];

const HAIR_COLORS = [
  "#d8d5cf",
  "#aaa49c",
  "#88705b",
  "#55463e",
];

const SKIN_COLORS = [
  "#f0c5a4",
  "#edc19e",
];

const ROOM_SLOTS = [
  { x: -2.8, z: -1.2 },
  { x: -1.4, z: -1.2 },
  { x: 0, z: -1.2 },
  { x: 1.4, z: -1.2 },
  { x: 2.8, z: -1.2 },
  { x: -2.8, z: 1.1 },
  { x: -1.4, z: 1.1 },
  { x: 0, z: 1.1 },
  { x: 1.4, z: 1.1 },
  { x: 2.8, z: 1.1 },
];

export function createResidentSimulation(options: {
  scene: THREE.Scene;
  block: BlockFn;
  floors: number[];
  floorGap: number;
  places: Place[];
}) {
  const { scene, block, floors, floorGap, places } = options;

  const characters: THREE.Group[] = [];

  const heightOf = (floor: number) =>
    (floor - 1) * floorGap + 0.32;

  // 픽셀 아트 입주민 캐릭터 생성
  const createCharacter = (index: number) => {
    const group = new THREE.Group();

    const shirt = SHIRT_COLORS[index % SHIRT_COLORS.length];
    const pants = PANTS_COLORS[index % PANTS_COLORS.length];
    const hair = HAIR_COLORS[index % HAIR_COLORS.length];
    const skin = SKIN_COLORS[index % SKIN_COLORS.length];

    // 몸통
    block(group, [0.65, 0.75, 0.38], [0, 1.12, 0], shirt);

    // 목
    block(group, [0.2, 0.2, 0.2], [0, 1.58, 0], skin);

    // 얼굴
    block(group, [0.44, 0.44, 0.42], [0, 1.83, 0], skin);

    // 머리카락
    block(group, [0.47, 0.2, 0.44], [0, 2.08, -0.01], hair);
    block(group, [0.45, 0.12, 0.2], [0, 1.98, 0.15], hair);

    // 눈
    block(group, [0.07, 0.07, 0.05], [-0.11, 1.85, 0.215], "#493b35");
    block(group, [0.07, 0.07, 0.05], [0.11, 1.85, 0.215], "#493b35");

    // 왼팔
    block(group, [0.22, 0.62, 0.23], [-0.39, 1.12, 0], shirt);
    block(group, [0.23, 0.22, 0.24], [-0.39, 0.77, 0], skin);

    // 오른팔
    block(group, [0.22, 0.62, 0.23], [0.39, 1.12, 0], shirt);
    block(group, [0.23, 0.22, 0.24], [0.39, 0.77, 0], skin);

    // 왼다리
    block(group, [0.25, 0.65, 0.27], [-0.17, 0.45, 0], pants);
    block(group, [0.3, 0.16, 0.36], [-0.17, 0.08, 0.06], "#665b55");

    // 오른다리
    block(group, [0.25, 0.65, 0.27], [0.17, 0.45, 0], pants);
    block(group, [0.3, 0.16, 0.36], [0.17, 0.08, 0.06], "#665b55");

    scene.add(group);
    characters.push(group);

    return group;
  };

  // 층별 객실에 입주 인원만큼 캐릭터 배치
  places.forEach((place) => {
    if (place.kind !== "room") return;
    if (!floors.includes(place.floor)) return;
    if (place.occupied <= 0) return;

    // 객실 한 곳에 최대 10명까지 표시
    const count = Math.min(
      Math.floor(place.occupied),
      ROOM_SLOTS.length
    );

    const isReversed = place.z > 0;

    for (let i = 0; i < count; i++) {
      const slot = ROOM_SLOTS[i];

      const character = createCharacter(i);

      // 객실 방향에 맞춰 배치
      const offsetX = isReversed ? -slot.x : slot.x;
      const offsetZ = isReversed ? -slot.z : slot.z;

      character.position.set(
        place.x + offsetX,
        heightOf(place.floor),
        place.z + offsetZ
      );

      // 캐릭터가 객실 출입문 방향을 바라보도록 설정
      character.rotation.y = isReversed ? Math.PI : 0;
    }
  });

  return {
    // 이전 코드와 호환하기 위한 빈 업데이트 함수
    // 캐릭터는 더 이상 이동하거나 걷지 않음
    update: (_delta: number) => {},

    // 3D 화면을 다시 만들 때 캐릭터 제거
    dispose: () => {
      characters.forEach((character) => {
        character.removeFromParent();
      });

      characters.length = 0;
    },
  };
}