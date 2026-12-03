import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Facility } from "../api/facilityApi";
import "./DigitalTwinPage.css";
import {getRooms,getRoomOccupancy} from "../api/roomApi";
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
};

function DigitalTwinPage() {
  const mountRef = useRef<HTMLDivElement>(null);

  const [rooms, setRooms] = useState<RoomWithOccupancy[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [floorFilter, setFloorFilter] = useState("전체");
  const [selectedItem, setSelectedItem] = useState<TwinItem | null>(null);

  // 객실 및 시설 데이터 조회
  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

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

        if (isMounted) {
          setRooms(roomsWithOccupancy);
          setFacilities(facilityData);
        }
      } catch (err) {
        console.error("디지털 트윈 데이터 조회 실패:", err);

        if (isMounted) {
          setError("객실 또는 시설 데이터를 불러오지 못했습니다.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Three.js 3D 화면 구성
  useEffect(() => {
    const container = mountRef.current;

    if (!container || loading || error) {
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#eaf0f4");

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );

    camera.position.set(42, 35, 42);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 9, 0);
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 12;
    controls.maxDistance = 100;

    // 조명
    const ambientLight = new THREE.HemisphereLight(
      0xffffff,
      0x8294a5,
      2.2
    );
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(
      0xffffff,
      2.5
    );
    directionalLight.position.set(20, 35, 20);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const selectableObjects: THREE.Mesh[] = [];

    // 층별 플랫폼 생성
    const floors =
      floorFilter === "전체"
        ? [1, 2, 3, 4, 5]
        : [Number(floorFilter)];

    floors.forEach((floor) => {
      const floorHeight = (floor - 1) * 5;

      const platform = new THREE.Mesh(
        new THREE.BoxGeometry(42, 0.4, 32),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.85,
        })
      );

      platform.position.set(0, floorHeight - 0.3, 0);
      platform.receiveShadow = true;
      scene.add(platform);

      const grid = new THREE.GridHelper(
        42,
        21,
        0x9aabb8,
        0xd5dfe6
      );

      grid.position.y = floorHeight - 0.08;
      scene.add(grid);
    });

    // 객실 상태별 색상
    const getRoomColor = (status: string) => {
      if (status === "사용 중") return 0x3984d6;
      if (status === "공실") return 0x35a985;
      return 0xe5a13a;
    };

    // 시설 상태별 색상
    const getFacilityColor = (status: string) => {
      if (status === "정상 운영") return 0x35a985;
      if (status === "점검 중") return 0xe5a13a;
      return 0xe05e5e;
    };

    // 모든 객실을 3D 객체로 생성
    rooms.forEach((room, index) => {
      const floor = Number(room.floor || 1);

      if (!floors.includes(floor)) return;

      let x = room.positionX ?? 0;
      let z = room.positionZ ?? 0;

      // 좌표가 모두 기본값 0인 객실은 겹치지 않도록 임시 배치
      if (x === 0 && z === 0 && rooms.length > 1) {
        x = ((index % 4) - 1.5) * 7;
        z = (Math.floor(index / 4) - 1) * 7;
      }

      const floorHeight = (floor - 1) * 5;

      const geometry = new THREE.BoxGeometry(4.5, 2.4, 4.5);

      const material = new THREE.MeshStandardMaterial({
        color: getRoomColor(room.status),
        roughness: 0.6,
        metalness: 0.05,
      });

      const mesh = new THREE.Mesh(geometry, material);

      mesh.position.set(
        x,
        floorHeight + 1.2 + (room.positionY ?? 0),
        z
      );

      mesh.castShadow = true;
      mesh.receiveShadow = true;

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
      };

      mesh.userData.twinItem = item;

      scene.add(mesh);
      selectableObjects.push(mesh);
    });

    // 모든 시설을 3D 객체로 생성
    facilities.forEach((facility, index) => {
      const floor = Number(facility.floor || 1);

      if (!floors.includes(floor)) return;

      let x = facility.positionX ?? 0;
      let z = facility.positionZ ?? 0;

      // 좌표가 모두 기본값 0인 시설은 임시 배치
      if (x === 0 && z === 0 && facilities.length > 1) {
        x = index % 2 === 0 ? -16 : 16;
        z = -8 + Math.floor(index / 2) * 8;
      }

      const floorHeight = (floor - 1) * 5;

      const geometry = new THREE.CylinderGeometry(
        1.2,
        1.2,
        2.8,
        6
      );

      const material = new THREE.MeshStandardMaterial({
        color: getFacilityColor(facility.status),
        roughness: 0.5,
      });

      const mesh = new THREE.Mesh(geometry, material);

      mesh.position.set(
        x,
        floorHeight + 1.4 + (facility.positionY ?? 0),
        z
      );

      mesh.castShadow = true;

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

      mesh.userData.twinItem = item;

      scene.add(mesh);
      selectableObjects.push(mesh);
    });

    // 마우스로 3D 객체 선택
    const handleClick = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();

      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      const intersects = raycaster.intersectObjects(
        selectableObjects
      );

      if (intersects.length > 0) {
        const item = intersects[0].object.userData
          .twinItem as TwinItem;

        setSelectedItem(item);
      }
    };

    renderer.domElement.addEventListener("click", handleClick);

    // 화면 크기에 맞춰 3D 화면 조정
    const handleResize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;

      if (width === 0 || height === 0) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 애니메이션
    let animationId = 0;

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    // 화면 종료 시 리소스 정리
    return () => {
      cancelAnimationFrame(animationId);

      resizeObserver.disconnect();

      renderer.domElement.removeEventListener(
        "click",
        handleClick
      );

      controls.dispose();

      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();

          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

          materials.forEach((material) => material.dispose());
        }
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
          <span className="digital-twin-live">
            LIVE DATA
          </span>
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
          <div className="digital-twin-canvas" ref={mountRef} />
        )}

        <div className="digital-twin-legend">
          <span>
            <i className="legend-dot room-active" />
            사용 중
          </span>
          <span>
            <i className="legend-dot room-vacant" />
            공실
          </span>
          <span>
            <i className="legend-dot room-maintenance" />
            점검 중
          </span>
          <span>
            <i className="legend-dot facility-stop" />
            운영 중단 시설
          </span>
        </div>
      </section>

      <section className="digital-twin-detail-panel">
        <div>
          <h2>선택 객체 정보</h2>
          <p>3D 공간에서 객실 또는 시설을 클릭하면 상세 정보가 표시됩니다.</p>
        </div>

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