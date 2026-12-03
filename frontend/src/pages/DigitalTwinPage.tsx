import { useEffect, useRef, useState,useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Facility } from "../api/facilityApi";
import "./DigitalTwinPage.css";
import { createResidentSimulation } from "../api/residentSimulation";
import { getRooms, getRoomOccupancy } from "../api/roomApi";
import { getFacilities } from "../api/facilityApi";
import type { RoomWithOccupancy } from "../api/roomApi";



type TwinItem = {
  id: number;
  kind: "객실" | "시설";
  name: string;
  floor: number;
  status: string;
  detail: string;
  positionX: number;
  positionY: number;
  positionZ: number;
  occupied?: number;
};

function DigitalTwinPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [rooms, setRooms] = useState<RoomWithOccupancy[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [floorFilter, setFloorFilter] = useState("전체");
  const [selectedItem, setSelectedItem] = useState<TwinItem | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const isMountedRef = useRef(false);

  // 컴포넌트 마운트 상태 관리
useEffect(() => {
  isMountedRef.current = true;

  return () => {
    isMountedRef.current = false;
  };
}, []);

// 객실 및 시설 데이터 조회 및 새로고침
const loadData = useCallback(async (initialLoad = false) => {
  if (initialLoad) {
    setLoading(true);
  } else {
    setRefreshing(true);
  }

  setError("");

  try {
    const [roomData, facilityData] = await Promise.all([
      getRooms(),
      getFacilities(),
    ]);

    const roomsWithOccupancy = await Promise.all(
      roomData.map(async (room) => {
        try {
          const occupied = await getRoomOccupancy(room.id);
          return { ...room, occupied };
        } catch {
          return { ...room, occupied: 0 };
        }
      })
    );

    if (!isMountedRef.current) return;

    setRooms(roomsWithOccupancy);
    setFacilities(facilityData);
    setLastUpdated(new Date());

  } catch (err) {
    console.error("디지털 트윈 데이터 조회 실패:", err);

    if (isMountedRef.current) {
      setError("객실 또는 시설 데이터를 불러오지 못했습니다.");
    }

  } finally {
    if (isMountedRef.current) {
      setLoading(false);
      setRefreshing(false);
    }
  }
}, []);

// 최초 진입 시 데이터 조회
useEffect(() => {
  void loadData(true);
}, [loadData]);

  // Three.js Pixel Art Silver Town
  useEffect(() => {
    const container = mountRef.current;
    if (!container || loading || error) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e3e8f0");

    const floorGap = 4.8;

    const floors =
      floorFilter === "전체"
        ? [1, 2, 3, 4, 5]
        : [Number(floorFilter)];

    const targetY =
      floorFilter === "전체"
        ? 10
        : (Number(floorFilter) - 1) * floorGap + 2;

    // 정사영 카메라: 픽셀 아트 건축 모형
    const aspect =
      container.clientWidth / Math.max(container.clientHeight, 1);

    const viewHeight = 38;

    const camera = new THREE.OrthographicCamera(
      (-viewHeight * aspect) / 2,
      (viewHeight * aspect) / 2,
      viewHeight / 2,
      -viewHeight / 2,
      0.1,
      300
    );

    camera.position.set(58, targetY + 45, 65);
    camera.lookAt(0, targetY, 0);

    // 블록 스타일 + 선명한 렌더링
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)
);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor("#e3e8f0");

    container.appendChild(renderer.domElement);

    const pixelScale = 1; // 렉이 있으면 0.85 정도로 낮추기

    const updateSize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;

      if (!width || !height) return;

      const currentAspect = width / height;

      camera.left = (-viewHeight * currentAspect) / 2;
      camera.right = (viewHeight * currentAspect) / 2;
      camera.top = viewHeight / 2;
      camera.bottom = -viewHeight / 2;
      camera.updateProjectionMatrix();

      renderer.setSize(
        Math.max(1, Math.floor(width * pixelScale)),
        Math.max(1, Math.floor(height * pixelScale)),
        false
      );
    };

    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.imageRendering = "auto";

    updateSize();

    const controls = new OrbitControls(
      camera,
      renderer.domElement
    );

    cameraRef.current = camera;
    controlsRef.current = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, targetY, 0);
    controls.minDistance = 18;
    controls.maxDistance = 110;
    controls.maxPolarAngle = Math.PI / 2.05;

    // 조명
    scene.add(
      new THREE.HemisphereLight(
        0xffffff,
        0xc9b99a,
        2.1
      )
    );

    const sun = new THREE.DirectionalLight(0xffe6bf, 2.2);
    sun.position.set(35, 55, 35);
    scene.add(sun);

    // 반복 도형과 재질 재사용
    const geometryCache = new Map<string, THREE.BufferGeometry>();
    const materialCache = new Map<string, THREE.MeshLambertMaterial>();

    const getGeometry = (size: [number, number, number]) => {
      const key = size.join(",");

      if (!geometryCache.has(key)) {
        geometryCache.set(
          key,
          new THREE.BoxGeometry(...size)
        );
      }

      return geometryCache.get(key)!;
    };

    const getMaterial = (
      color: THREE.ColorRepresentation
    ) => {
      const key = String(color);

      if (!materialCache.has(key)) {
        materialCache.set(
          key,
          new THREE.MeshLambertMaterial({
            color,
            flatShading: true,
          })
        );
      }

      return materialCache.get(key)!;
    };

    // 블록 생성
    const block = (
      parent: THREE.Object3D,
      size: [number, number, number],
      pos: [number, number, number],
      color: THREE.ColorRepresentation
    ) => {
      const mesh = new THREE.Mesh(
        getGeometry(size),
        getMaterial(color)
      );

      mesh.position.set(...pos);
      parent.add(mesh);

      return mesh;
    };
    // 픽셀 스타일 이름표
    const addLabel = (
      parent: THREE.Object3D,
      text: string,
      pos: [number, number, number],
      width = 4
    ) => {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 128;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, 512, 128);

      ctx.fillStyle = "#fffdf3";
      ctx.fillRect(4, 4, 504, 120);

      ctx.fillStyle = "#788daa";
      ctx.fillRect(4, 4, 504, 9);

      ctx.fillStyle = "#364356";
      ctx.font = 'bold 48px "Malgun Gothic", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.fillText(text, 256, 70, 470);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;

      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          depthTest: false,
        })
      );

      sprite.position.set(...pos);
      sprite.scale.set(width, width * 0.25, 1);

      parent.add(sprite);
    };

    // 선택 가능한 객체 목록
    const selectableObjects: THREE.Mesh[] = [];


    // ------------------------------------------------
    // 1. 잔디와 건물 기초
    // ------------------------------------------------

    block(scene, [100, 0.5, 90], [0, -1.2, 5], "#a8bcd8");

    // 건물 받침
    block(scene, [60, 0.8, 37], [0, -0.55, 0], "#d9c9a8");
    block(scene, [58, 0.25, 35], [0, -0.05, 0], "#fff1d4");

    // 입구 앞 돌길
    block(scene, [9, 0.15, 18], [0, -0.78, 25], "#d4d8de");
    block(scene, [7, 0.16, 17], [0, -0.68, 25], "#f5ead6");

    // 정원 화단
    [-23, -13, 13, 23].forEach((x) => {
      block(scene, [5, 0.5, 4], [x, -0.65, 24], "#8da1bd");
    });

    // 복셀 나무
    const addTree = (x: number, z: number) => {
      const group = new THREE.Group();

      block(group, [0.8, 2.4, 0.8], [0, 1.2, 0], "#98704e");

      block(group, [2.5, 2.1, 2.5], [0, 3, 0], "#7089ac");
      block(group, [1.8, 1.5, 1.8], [-0.8, 3.9, 0], "#829bbd");
      block(group, [1.8, 1.5, 1.8], [0.8, 3.9, 0], "#6581a9");

      block(group, [2.4, 0.35, 2.4], [0, 0.18, 0], "#768dae");

      group.position.set(x, -0.8, z);
      scene.add(group);
    };

    [-23, -13, 13, 23].forEach((x) => addTree(x, 24));

    // 벤치
    const addBench = (x: number, z: number) => {
      block(scene, [3.2, 0.3, 0.8], [x, -0.2, z], "#a8825e");
      block(scene, [3.2, 0.9, 0.2], [x, 0.2, z - 0.3], "#a8825e");
      block(scene, [0.2, 0.8, 0.2], [x - 1.2, -0.5, z], "#717c8b");
      block(scene, [0.2, 0.8, 0.2], [x + 1.2, -0.5, z], "#717c8b");
    };

    addBench(-15, 29);
    addBench(15, 29);

    // 꽃밭
    const petals = ["#f2a7b5", "#f6d06f", "#ffffff", "#c7a6e0"];
    [-23, -13, 13, 23].forEach((x) => {
      for (let i = 0; i < 12; i++) {
        const fx = x - 1.9 + (i % 4) * 1.25;
        const fz = 25.9 + Math.floor(i / 4) * 0.6;
        block(scene, [0.12, 0.5, 0.12], [fx, -0.7, fz], "#5f7696");
        block(scene, [0.45, 0.3, 0.45], [fx, -0.35, fz], petals[(i + Math.abs(x)) % 4]);
      }
    });

    // 산책로 가로등
    [-5.5, 5.5].forEach((x) => {
      [21, 27, 33].forEach((z) => {
        block(scene, [0.2, 2.6, 0.2], [x, 0.4, z], "#6f767f");
        block(scene, [0.6, 0.5, 0.6], [x, 1.9, z], "#ffe3a3");
        block(scene, [0.8, 0.15, 0.8], [x, 2.22, z], "#6f767f");
      });
    });

    // 연못
    block(scene, [11, 0.2, 8], [37, -0.88, 20], "#e8dcc0");
    block(scene, [9.6, 0.2, 6.6], [37, -0.82, 20], "#8fcbd6");

    // 정원 둘레 나무
    [-38, 38].forEach((x) => {
      [-18, -6, 6, 34].forEach((z) => addTree(x, z));
    });

    // 실버타운 입구 간판
    block(scene, [12, 2.4, 0.5], [0, 1.1, 18], "#788daa");
    block(scene, [11.3, 1.7, 0.15], [0, 1.2, 18.3], "#fff3d8");
    addLabel(scene, "SILVER TOWN", [0, 1.6, 18.5], 9);

    // ------------------------------------------------
    // 2. 층별 건물 구조
    // ------------------------------------------------

    floors.forEach((floor) => {
      const y = (floor - 1) * floorGap;

      // 바닥
      block(scene, [57, 0.38, 34], [0, y, 0], "#f1e9d6");

      // 복도
      block(scene, [52, 0.13, 4.6], [0, y + 0.25, 0], "#d8dfe9");
      block(scene, [52, 0.1, 0.15], [0, y + 0.36, -2.25], "#8e9aaa");
      block(scene, [52, 0.1, 0.15], [0, y + 0.36, 2.25], "#8e9aaa");

      // 건물 후면
      block(scene, [57, 4.0, 0.45], [0, y + 2.15, -16.8], "#ecd5b8");

      // 좌우 외벽
      block(scene, [0.45, 4.0, 34], [-28.2, y + 2.15, 0], "#ecd5b8");
      block(scene, [0.45, 4.0, 34], [28.2, y + 2.15, 0], "#ecd5b8");

      // 후면 창문
      [-20, -10, 0, 10, 20].forEach((x) => {
        block(
          scene,
          [3.5, 1.5, 0.08],
          [x, y + 2.3, -16.55],
          "#91c9d2"
        );

        block(
          scene,
          [0.12, 1.6, 0.1],
          [x, y + 2.3, -16.48],
          "#fff2d8"
        );
      });

      // 전면 발코니 난간
      block(scene, [57, 0.4, 0.2], [0, y + 0.65, 16.8], "#839ab9");

      // 층 번호 표지
      addLabel(scene, `${floor}F`, [-30, y + 2.5, 0], 4);
    });

    // ------------------------------------------------
    // 3. 엘리베이터와 계단
    // ------------------------------------------------

    floors.forEach((floor) => {
      const y = (floor - 1) * floorGap;

      // 엘리베이터 코어
      block(scene, [4.5, 3.6, 4.5], [-24, y + 2, 0], "#c8cfd9");
      block(scene, [2.1, 2.6, 0.15], [-24, y + 1.6, 2.25], "#7289a9");
      block(scene, [2.1, 0.2, 0.2], [-24, y + 3, 2.35], "#f5efdc");

      addLabel(scene, "LIFT", [-24, y + 4, 0], 3.5);

      // 계단
      block(scene, [4.5, 3.6, 5], [-24, y + 2, 9], "#e8deca");

      for (let step = 0; step < 7; step++) {
        block(
          scene,
          [3.4, 0.2, 0.6],
          [-24, y + 0.45 + step * 0.33, 7 + step * 0.55],
          "#a4adb9"
        );
      }

      addLabel(scene, "STAIR", [-24, y + 4, 9], 3.5);
    });

    // ------------------------------------------------
    // 4. 객실
    // ------------------------------------------------

    const roomColumns = [-18, -8, 2, 12];

    const roomColor = (status: string) => {
      if (status === "사용 중") return "#3559b5";
      if (status === "공실") return "#6cc3ee";
      return "#e5a34e";
    };

    rooms.forEach((room) => {
      const floor = Number(room.floor || 1);
      if (!floors.includes(floor)) return;

      const floorRooms = rooms.filter(
        (item) => Number(item.floor || 1) === floor
      );

      const index = floorRooms.findIndex(
        (item) => item.id === room.id
      );

      let x = room.positionX ?? 0;
      let z = room.positionZ ?? 0;

      // 기본 좌표가 없는 방은 복도 양쪽으로 배치
      if (x === 0 && z === 0) {
        x = roomColumns[index % 4];
        z = Math.floor(index / 4) % 2 === 0 ? -8 : 8;
      }

      const y = (floor - 1) * floorGap + (room.positionY ?? 0);

      const group = new THREE.Group();
      group.position.set(x, y, z);

      // 앞쪽 객실은 복도를 바라보도록 회전
      if (z > 0) group.rotation.y = Math.PI;

      scene.add(group);

      const color = roomColor(room.status);

      const item: TwinItem = {
        id: room.id,
        kind: "객실",
        name: room.roomNumber,
        floor,
        status: room.status,
        detail: `${room.roomType} · ${room.area}㎡ · ${room.occupied}/${room.capacity}명`,
        positionX: x,
        positionY: room.positionY ?? 0,
        positionZ: z,
        occupied: room.occupied,
      };

      // 객실 바닥
      block(group, [8.5, 0.25, 7.2], [0, 0.2, 0], "#f7efd9");

      // 벽
      block(group, [8.5, 2.8, 0.25], [0, 1.6, -3.55], "#efe5d1");
      block(group, [0.25, 2.8, 7.2], [-4.15, 1.6, 0], "#e8ddc8");
      block(group, [0.25, 2.8, 7.2], [4.15, 1.6, 0], "#e8ddc8");

      // 출입구 양옆 벽
      block(group, [2.7, 2.7, 0.2], [-2.8, 1.55, 3.55], "#efe5d1");
      block(group, [2.7, 2.7, 0.2], [2.8, 1.55, 3.55], "#efe5d1");

      // 창문
      block(group, [3.4, 1.3, 0.08], [0, 2.1, -3.7], "#8bc6d2");

      // 상태 표시판
      block(group, [1.5, 0.35, 0.15], [0, 2.4, 3.68], color);

      // 침대 프레임
      block(group, [2.2, 0.4, 3.2], [-2, 0.58, -0.2], "#a98461");

      // 매트리스
      block(group, [2.05, 0.2, 3.05], [-2, 0.88, -0.2], "#fffdf5");

      // 이불
      block(group, [2, 0.13, 1.8], [-2, 1.05, 0.4], "#9fb0c9");

      // 베개
      block(group, [1.5, 0.2, 0.45], [-2, 1.05, -1.35], "#ffffff");

      // 협탁
      block(group, [0.85, 0.8, 0.85], [-0.4, 0.7, 1.9], "#bc9873");

      // 조명
      block(group, [0.35, 0.35, 0.35], [-0.4, 1.3, 1.9], "#f4d88b");

      // 옷장
      block(group, [1.35, 2.1, 1.3], [3, 1.35, -2.35], "#c5a984");
      block(group, [0.1, 1.7, 0.1], [3, 1.35, -1.68], "#947755");

      // 책상
      block(group, [1.8, 0.18, 0.9], [2.8, 1.0, 1.0], "#bd9c77");
      block(group, [0.15, 0.95, 0.15], [2.1, 0.5, 1.0], "#947755");
      block(group, [0.15, 0.95, 0.15], [3.5, 0.5, 1.0], "#947755");

      // 의자
      block(group, [0.9, 0.3, 0.85], [2.8, 0.65, 2.2], "#8293ab");
      block(group, [0.9, 0.8, 0.18], [2.8, 1.0, 2.55], "#8293ab");

      addLabel(group, room.roomNumber, [0, 3.25, 0], 4.5);

      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(8.3, 3.2, 7),
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          colorWrite: false,
        })
      );

      hitbox.position.y = 1.6;
      hitbox.userData.twinItem = item;
      group.add(hitbox);
      selectableObjects.push(hitbox);
    });

    // ------------------------------------------------
    // 5. 공용시설
    // ------------------------------------------------

    const facilityColor = (status: string) => {
      if (status === "정상 운영") return "#557aad";
      if (status === "점검 중") return "#e5a34e";
      return "#d97a78";
    };

    facilities.forEach((facility, index) => {
      const floor = Number(facility.floor ?? 1);
      if (!floors.includes(floor)) return;

      let x = facility.positionX ?? 0;
      let z = facility.positionZ ?? 0;

      if (x === 0 && z === 0) {
        x = 22;
        z = -8 + (index % 3) * 8;
      }

      const y =
        (floor - 1) * floorGap + (facility.positionY ?? 0);

      const group = new THREE.Group();
      group.position.set(x, y, z);
      // 객실처럼 입구가 복도를 향하도록 회전
      if (z > 0) group.rotation.y = Math.PI;
      scene.add(group);

      const color = facilityColor(facility.status);
      const type = `${facility.facilityName} ${facility.facilityType}`;

      const item: TwinItem = {
        id: facility.id,
        kind: "시설",
        name: facility.facilityName,
        floor,
        status: facility.status,
        detail: facility.facilityType,
        positionX: x,
        positionY: facility.positionY ?? 0,
        positionZ: z,
      };

      block(group, [5.5, 0.25, 6], [0, 0.2, 0], "#f5ead5");
      block(group, [5.5, 2.5, 0.2], [0, 1.5, -3], "#e9dfca");
      block(group, [0.2, 2.5, 6], [-2.65, 1.5, 0], "#e9dfca");
      block(group, [0.2, 2.5, 6], [2.65, 1.5, 0], "#e9dfca");

      // 시설별 픽셀 아트 인테리어

      // 식당 / 카페
      if (/식당|카페|식음|dining|cafe/i.test(type)) {

        // 식탁 2개
        [-1.25, 1.25].forEach((tx) => {
          block(group, [1.5, 0.18, 1.1], [tx, 1.05, -0.3], "#b99670");

          // 식탁 다리
          block(group, [0.13, 0.8, 0.13], [tx - 0.5, 0.55, -0.3], "#927657");
          block(group, [0.13, 0.8, 0.13], [tx + 0.5, 0.55, -0.3], "#927657");

          // 의자
          [-1.1, 1.1].forEach((cz) => {
            block(group, [0.65, 0.55, 0.65], [tx, 0.65, -0.3 + cz], "#82aaa0");
            block(group, [0.65, 0.7, 0.16], [tx, 1.0, -0.65 + cz], "#82aaa0");
          });
        });

        // 배식대
        block(group, [3.8, 1.0, 0.65], [0, 0.85, -2.25], "#d9c3a0");
        block(group, [3.9, 0.15, 0.75], [0, 1.4, -2.25], "#a5bdb0");

        // 메뉴판
        block(group, [1.7, 1.0, 0.12], [0, 2.0, -2.8], "#719d91");

        // 식물 장식
        block(group, [0.45, 0.6, 0.45], [-2.0, 0.55, -2.2], "#75a978");
      }

      // 휴게실 / 라운지
      else if (/휴게|라운지|lounge|rest/i.test(type)) {

        // 소파
        block(group, [3.2, 0.65, 1.0], [0, 0.75, -1.25], "#8fb4ae");
        block(group, [3.2, 0.85, 0.2], [0, 1.15, -1.7], "#719e98");
        block(group, [0.25, 0.8, 1.0], [-1.5, 0.85, -1.25], "#719e98");
        block(group, [0.25, 0.8, 1.0], [1.5, 0.85, -1.25], "#719e98");

        // 쿠션
        block(group, [0.75, 0.16, 0.55], [-0.85, 1.13, -1.15], "#f0d7ab");
        block(group, [0.75, 0.16, 0.55], [0.85, 1.13, -1.15], "#e6b6a6");

        // 테이블
        block(group, [1.8, 0.18, 1.0], [0, 0.75, 0.7], "#c1a17e");
        block(group, [0.15, 0.55, 0.15], [-0.7, 0.4, 0.7], "#927657");
        block(group, [0.15, 0.55, 0.15], [0.7, 0.4, 0.7], "#927657");

        // TV와 TV장
        block(group, [2.2, 1.3, 0.15], [0, 1.55, -2.75], "#526c75");
        block(group, [2.5, 0.55, 0.55], [0, 0.55, -2.35], "#c3aa86");

        // 화분
        block(group, [0.5, 0.6, 0.5], [-2.0, 0.55, 1.8], "#b68e70");
        block(group, [0.75, 0.8, 0.75], [-2.0, 1.2, 1.8], "#79a77c");
      }

      // 운동시설 / 재활실
      else if (/운동|재활|체력|헬스|gym|fitness/i.test(type)) {

        // 운동 매트
        block(group, [3.8, 0.12, 2.2], [0, 0.38, 0.2], "#a7c6c2");

        // 재활 운동용 지지대
        block(group, [0.15, 1.6, 0.15], [-1.65, 1.15, -1.7], "#8a9c9b");
        block(group, [0.15, 1.6, 0.15], [1.65, 1.15, -1.7], "#8a9c9b");
        block(group, [3.4, 0.15, 0.15], [0, 1.9, -1.7], "#8a9c9b");

        // 운동기구
        block(group, [0.8, 0.4, 1.5], [-1.1, 0.9, 1.4], "#719aa0");
        block(group, [0.2, 1.5, 0.2], [-1.1, 1.8, 1.4], "#718e98");
        block(group, [1.4, 0.18, 0.18], [-1.1, 2.5, 1.4], "#718e98");

        // 재활용 의자
        block(group, [0.9, 0.25, 0.9], [1.2, 0.75, 0.9], "#c7a77e");
        block(group, [0.9, 0.8, 0.15], [1.2, 1.15, 1.3], "#c7a77e");
      }

      // 의료 / 간호 / 진료실
      else if (/의료|간호|진료|치료|병원|상담|health|medical|clinic/i.test(type)) {

        // 진료 침대
        block(group, [1.5, 0.45, 2.6], [-1.0, 0.65, 0.2], "#dce8e2");
        block(group, [1.5, 0.15, 2.3], [-1.0, 0.95, 0.2], "#ffffff");
        block(group, [1.5, 0.85, 0.18], [-1.0, 1.25, -1.1], "#91bcb3");

        // 의료 장비
        block(group, [0.85, 1.5, 0.6], [1.65, 1.15, -1.7], "#e2e9e6");
        block(group, [0.5, 0.35, 0.12], [1.65, 1.55, -1.37], "#75aaa2");

        // 책상
        block(group, [1.7, 0.18, 0.85], [1.2, 1.05, 1.65], "#c1a17e");

        // 의자
        block(group, [0.8, 0.25, 0.8], [1.2, 0.65, 2.4], "#82aaa0");
        block(group, [0.8, 0.7, 0.15], [1.2, 1.0, 2.75], "#82aaa0");
      }

      // 그 외 일반 공용시설
      else {

        // 안내 데스크
        block(group, [2.8, 0.95, 0.9], [0, 0.85, -1.7], "#c5a782");
        block(group, [2.9, 0.15, 1.0], [0, 1.4, -1.7], "#e4d3b5");

        // 안내 모니터
        block(group, [1.1, 0.65, 0.12], [0, 1.85, -2.1], "#718f91");

        // 대기용 소파
        block(group, [1.0, 0.7, 0.85], [-1.1, 0.7, 0.8], "#86aaa1");
        block(group, [1.0, 0.7, 0.85], [1.1, 0.7, 0.8], "#86aaa1");

        // 테이블
        block(group, [1.2, 0.15, 0.8], [0, 0.75, 1.9], "#c3a47f");
      }

      // 시설 상태 표시
      block(group, [1.8, 0.3, 0.15], [0, 2.25, 3.05], color);

      addLabel(group, facility.facilityName, [0, 3.1, 0], 5.2);

      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(5.4, 3, 5.8),
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          colorWrite: false,
        })
      );

      hitbox.position.y = 1.5;
      hitbox.userData.twinItem = item;
      group.add(hitbox);
      selectableObjects.push(hitbox);
    });
    // ------------------------------------------------
    // 렉 줄이기: 움직이지 않는 블록을 색상별로 하나로 합침
    // ------------------------------------------------

    scene.updateMatrixWorld(true);

    const staticBlocks = new Map<THREE.Material, THREE.Mesh[]>();

    scene.traverse((object) => {
      if (
        object instanceof THREE.Mesh &&
        object.material instanceof THREE.MeshLambertMaterial
      ) {
        const list = staticBlocks.get(object.material) ?? [];
        list.push(object);
        staticBlocks.set(object.material, list);
      }
    });

    staticBlocks.forEach((meshes, material) => {
      const parts = meshes.map((mesh) =>
        mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
      );
      const merged = mergeGeometries(parts);
      parts.forEach((part) => part.dispose());
      if (!merged) return;

      meshes.forEach((mesh) => mesh.removeFromParent());
      scene.add(new THREE.Mesh(merged, material));
      geometryCache.set(
        `merged-${merged.uuid}`,
        merged
      );
    });

    // ------------------------------------------------
    // 5-1. 입주민 및 직원 시뮬레이션
    // ------------------------------------------------

    const simulation = createResidentSimulation({
        scene,
        block,
        floors,
        floorGap,
        places: selectableObjects.map((object) => {
          const item = object.userData.twinItem as TwinItem;
          return {
            kind: item.kind === "객실" ? "room" : "facility",
            floor: item.floor,
            x: item.positionX,
            z: item.positionZ,
            status: item.status,
            occupied: item.occupied ?? 0,
          };
        }),
      });

    // ------------------------------------------------
    // 6. 마우스로 객실 및 시설 선택
    // ------------------------------------------------

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handleClick = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();

      mouse.x =
        ((event.clientX - rect.left) / rect.width) * 2 - 1;

      mouse.y =
        -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      const intersects = raycaster.intersectObjects(
        selectableObjects
      );

      if (intersects.length > 0) {
        setSelectedItem(
          intersects[0].object.userData.twinItem as TwinItem
        );
      } else {
        setSelectedItem(null);
      }
    };

    renderer.domElement.addEventListener("click", handleClick);

    // 크기 변경 대응
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    let animationId = 0;
    let lastTime = 0;

    const animate = (now: number) => {
      animationId = requestAnimationFrame(animate);

      // 초당 최대 약 30프레임
      if (now - lastTime < 1000 / 30) return;

      lastTime = now;

      // 카메라 조작 및 화면 렌더링
      controls.update();
      renderer.render(scene, camera);
    };

    animationId = requestAnimationFrame(animate);

    // 정리
    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();

      renderer.domElement.removeEventListener(
        "click",
        handleClick
      );

      controls.dispose();
      simulation.dispose();
      cameraRef.current = null;
      controlsRef.current = null;

      scene.traverse((object) => {
        if (object instanceof THREE.Sprite) {
          object.material.map?.dispose();
          object.material.dispose();
        }
      });

      geometryCache.forEach((geometry) => geometry.dispose());
      materialCache.forEach((material) => material.dispose());

      selectableObjects.forEach((object) => {
        object.geometry.dispose();

        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach((material) => {
          material.dispose();
        });
      });

      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [rooms, facilities, floorFilter, loading, error]);



  const occupiedRooms = rooms.filter(
    (room) => room.status === "사용 중"
  ).length;

  const vacantRooms = rooms.filter(
    (room) => room.status === "공실"
  ).length;

  const maintenanceRooms = rooms.filter(
    (room) => room.status === "점검 중"
  ).length;
  // 카메라 확대
  const zoomIn = () => {
    const camera = cameraRef.current;
    if (!camera) return;

    camera.zoom = Math.min(camera.zoom + 0.2, 2.5);
    camera.updateProjectionMatrix();
  };

  // 카메라 축소
  const zoomOut = () => {
    const camera = cameraRef.current;
    if (!camera) return;

    camera.zoom = Math.max(camera.zoom - 0.2, 0.6);
    camera.updateProjectionMatrix();
  };

  // 카메라 초기화
  const resetCamera = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;

    if (!camera || !controls) return;

    const targetY =
      floorFilter === "전체"
        ? 10
        : (Number(floorFilter) - 1) * 4.8 + 2;

    camera.position.set(58, targetY + 45, 65);
    camera.zoom = 1;
    camera.updateProjectionMatrix();

    controls.target.set(0, targetY, 0);
    controls.update();
  };

  // 정면 보기
  const frontCamera = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;

    if (!camera || !controls) return;

    const targetY =
      floorFilter === "전체"
        ? 10
        : (Number(floorFilter) - 1) * 4.8 + 2;

    camera.position.set(0, targetY + 18, 75);
    camera.zoom = 1;
    camera.updateProjectionMatrix();

    controls.target.set(0, targetY, 0);
    controls.update();
  };

  // 선택한 객실 또는 시설 중심으로 이동
  const focusSelectedItem = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;

    if (!camera || !controls || !selectedItem) return;

    const target = new THREE.Vector3(
      selectedItem.positionX,
      (selectedItem.floor - 1) * 4.8 +
      selectedItem.positionY + 1.5,
      selectedItem.positionZ
    );

    const offset = camera.position.clone().sub(controls.target);

    camera.position.copy(target.clone().add(offset));
    controls.target.copy(target);
    controls.update();
  };




  return (
    <div className="digital-twin-page">
      <section className="digital-twin-heading">
        <div>
          <span className="digital-twin-eyebrow">
            DIGITAL TWIN CONTROL CENTER
          </span>
          <h1>3D 디지털 트윈</h1>
          <p>
            실버타운의 객실 배치와 시설 운영 현황을 3D 공간에서 확인합니다.
          </p>
        </div>

        <div className="digital-twin-floor-filter">
          <label htmlFor="twin-floor">층 선택</label>
          <select
            id="twin-floor"
            value={floorFilter}
            onChange={(event) => {
              setFloorFilter(event.target.value);
              setSelectedItem(null);
            }}
          >
            <option value="전체">전체 층</option>
            <option value="1">1층</option>
            <option value="2">2층</option>
            <option value="3">3층</option>
            <option value="4">4층</option>
            <option value="5">5층</option>
          </select>
        </div>
      </section>

      <section className="digital-twin-summary">
        <article className="digital-twin-summary-card">
          <span>전체 객실</span>
          <strong>{rooms.length}<small>실</small></strong>
        </article>

        <article className="digital-twin-summary-card">
          <span>사용 중</span>
          <strong>{occupiedRooms}<small>실</small></strong>
        </article>

        <article className="digital-twin-summary-card">
          <span>공실</span>
          <strong>{vacantRooms}<small>실</small></strong>
        </article>

        <article className="digital-twin-summary-card">
          <span>점검 중</span>
          <strong>{maintenanceRooms}<small>실</small></strong>
        </article>

        <article className="digital-twin-summary-card">
          <span>등록 시설</span>
          <strong>{facilities.length}<small>개</small></strong>
        </article>
      </section>

      <section className="digital-twin-view-panel">
        <div className="digital-twin-view-heading">
          <div>
            <h2>실버타운 공간 배치</h2>
            <p>마우스로 회전·확대하고 객실이나 시설을 선택할 수 있습니다.</p>
          </div>
              <div className="digital-twin-view-actions">
          <span className="digital-twin-sync-time">
            {lastUpdated
              ? `최근 동기화 ${lastUpdated.toLocaleTimeString("ko-KR")}`
              : "동기화 대기"}
          </span>

          <span className="digital-twin-live">
            DB CONNECTED
          </span>

          <button
            type="button"
            className="digital-twin-refresh-button"
            onClick={() => void loadData(false)}
            disabled={refreshing || loading}
          >
            {refreshing ? "불러오는 중..." : "↻ 데이터 새로고침"}
          </button>
        </div>
        </div>

        {loading ? (
          <div className="digital-twin-message">
            3D 공간 데이터를 불러오는 중입니다...
          </div>
        ) : error ? (
          <div className="digital-twin-message digital-twin-error">
            {error}
          </div>
        ) : (
          <>
            <div className="digital-twin-canvas" ref={mountRef} />

            <div className="digital-twin-camera-controls">
              <div className="digital-twin-camera-group">
                <span>CAMERA CONTROL</span>

                <button type="button" onClick={zoomOut}>
                  −
                </button>

                <button type="button" onClick={zoomIn}>
                  +
                </button>

                <button type="button" onClick={resetCamera}>
                  ◇ 초기화
                </button>
              </div>

              <div className="digital-twin-camera-group">
                <button type="button" onClick={frontCamera}>
                  정면 보기
                </button>

                <button type="button" onClick={resetCamera}>
                  입체 보기
                </button>

                <button
                  type="button"
                  onClick={focusSelectedItem}
                  disabled={!selectedItem}
                >
                  선택 객체 보기
                </button>
              </div>
            </div>
          </>
        )}

        {selectedItem ? (
          <div className="digital-twin-selected">
            <span className="digital-twin-selected-type">
              {selectedItem.kind}
            </span>

            <strong>{selectedItem.name}</strong>

            <span>{selectedItem.floor}층</span>
            <span>{selectedItem.detail}</span>
            <span>상태: {selectedItem.status}</span>

            <span>
              좌표: X {selectedItem.positionX.toFixed(1)} /
              Y {selectedItem.positionY.toFixed(1)} /
              Z {selectedItem.positionZ.toFixed(1)}
            </span>
          </div>
        ) : (
          <div className="digital-twin-no-selection">
            선택된 객체가 없습니다.
          </div>
        )}
      </section>
    </div>
  );
}

export default DigitalTwinPage;