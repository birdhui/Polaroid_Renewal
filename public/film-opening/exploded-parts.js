// The supplied GLB contains the exterior meshes. These internal pieces
// use the same coordinate system so the reference timeline can animate them.
window.buildFilmExplodedScene = function buildFilmExplodedScene(THREE, camera) {
  const { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial } = THREE;
  const groups = {};
  const scene = new Group();

  const materials = {
    board: new MeshStandardMaterial({ color: 0x28564a, roughness: 0.62 }),
    chip: new MeshStandardMaterial({ color: 0x22242a, roughness: 0.52 }),
    contact: new MeshStandardMaterial({ color: 0xb69350, metalness: 0.7, roughness: 0.32 }),
    metal: new MeshStandardMaterial({ color: 0x989ba1, metalness: 0.75, roughness: 0.34 }),
    frame: new MeshStandardMaterial({ color: 0x313438, roughness: 0.56 }),
  };

  function part(name, group) {
    const assembly = new Group();
    assembly.name = name;
    groups[name] = group;
    scene.add(assembly);
    return assembly;
  }

  function mesh(assembly, geometry, material, x, y, z) {
    const piece = new Mesh(geometry, materials[material]);
    piece.position.set(x, y, z);
    assembly.add(piece);
    return piece;
  }

  function box(assembly, material, size, position) {
    return mesh(assembly, new BoxGeometry(...size), material, ...position);
  }

  camera.traverse(({ name }) => {
    if (/^Front_Lens/.test(name)) groups[name] = 'hood';
    else if (/^Front_/.test(name)) groups[name] = 'front';
    else if (/^Rear_|^Side_USBC/.test(name)) groups[name] = 'rear';
    else if (name === 'Tray_Film_Shield') groups[name] = 'shield';
    else if (/^Tray_/.test(name)) groups[name] = 'roller';
    else if (name === 'Body_Film_Tray') groups[name] = 'door';
  });

  const board = part('FilmCircuitBoard', 'pcb');
  box(board, 'board', [.084, .05, .002], [0, .054, .002]);
  box(board, 'chip', [.017, .013, .003], [.014, .055, .004]);
  box(board, 'chip', [.011, .009, .003], [-.019, .048, .004]);
  for (let pin = 0; pin < 8; pin++) {
    const x = -.031 + pin * .008;
    box(board, 'contact', [.004, .008, .0007], [x, .073, .0035]);
  }

  const battery = part('FilmBatteryPack', 'battery');
  box(battery, 'frame', [.067, .023, .012], [0, .024, -.015]);
  box(battery, 'metal', [.057, .018, .001], [0, .024, -.0215]);
  box(battery, 'contact', [.012, .008, .004], [.027, .028, -.009]);

  const roller = part('FilmRollerAssembly', 'roller');
  for (const y of [.016, .022]) {
    const cylinder = mesh(roller, new CylinderGeometry(.003, .003, .084, 24), 'metal', 0, y, .029);
    cylinder.rotation.z = Math.PI / 2;
  }

  // The reference's optical data stores points as [x, -z, y].
  const opticalPoint = (x, y, z) => [x, -z, y];
  const lens = opticalPoint(.00245, .0704, .218);
  const sensor = opticalPoint(.00245, .066, .009);
  const cone = (width) => [[...lens, width], [lens[0], sensor[1], sensor[2], width * .12]];
  const rays = Array.from({ length: 12 }, (_, index) => {
    const angle = index / 12 * Math.PI * 2;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    return [index, [
      opticalPoint(lens[0] + x * .034, .0704 + y * .035, .285),
      opticalPoint(lens[0] + x * .008, .0704 + y * .008, .218),
      opticalPoint(lens[0] - x * .002, .069 - y * .002, .127),
      opticalPoint(sensor[0] + x * .008, .066 + y * .007, .026),
      opticalPoint(sensor[0] + x * .011, .066 + y * .009, .009),
    ]];
  });

  return {
    scene,
    data: {
      new: [],
      grp: groups,
      ex: {
        front: [[0, -.077, .014], .43, .53],
        rear: [[0, .103, .014], .37, .47],
        pcb: [[0, .044, .027], .33, .43],
        battery: [[0, .087, -.038], .28, .38],
        door: [[0, -.11, -.065], .23, .33],
        roller: [[0, -.091, -.037], .20, .30],
        shield: [[0, -.128, -.041], .17, .27],
        hood: [[0, -.181, 0], .15, .25],
      },
      cones: { core: cone(.012), warm: cone(.019), violet: cone(.017), cool: cone(.016), inner: cone(.008) },
      rays,
    },
  };
};