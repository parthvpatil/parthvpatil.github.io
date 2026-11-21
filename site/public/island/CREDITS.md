# Island assets

| Asset | Source | License |
| --- | --- | --- |
| `hdri/qwantani_dusk_2_puresky_2k.hdr` | [Poly Haven](https://polyhaven.com/a/qwantani_dusk_2_puresky) | CC0 |
| `models/coast_rocks_05.glb`, `boulder_01.glb`, `namaqualand_boulder_02.glb`, `namaqualand_cliff_01.glb`, `rock_moss_set_01.glb` | Poly Haven | CC0 |
| `models/island_tree_01.glb`, `island_tree_02.glb`, `fern_02.glb`, `grass_bermuda_01.glb` | Poly Haven | CC0 |
| `tex/cliff_side_*`, `tex/coast_sand_01_*`, `tex/leafy_grass_*` | Poly Haven | CC0 |
| `b1/*.glb` | Unitree B1 meshes from [unitreerobotics/unitree_ros](https://github.com/unitreerobotics/unitree_ros) | BSD-3 (see `b1/LICENSE-unitree-BSD3.txt`) |

Models were converted to meshopt-compressed GLB with WebP textures at 1k (gltf-transform `optimize`, simplified). The B1 Collada meshes were converted to GLB in the URDF frame and simplified; the joint tree is rebuilt in `src/scenes/b1.ts` from `b1.urdf`.
