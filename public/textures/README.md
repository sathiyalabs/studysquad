# CC0 PBR assets

The following 1K maps were downloaded from the Poly Haven asset API with the
`StudySquadAssetSync/1.0` User-Agent. Poly Haven releases its assets under CC0:
https://polyhaven.com/license

| Local set | Poly Haven asset | Maps |
| --- | --- | --- |
| `hdr/bambanani_sunset_1k.hdr` | [`bambanani_sunset`](https://polyhaven.com/a/bambanani_sunset) | 1K HDRI |
| `oak/` | [`oak_veneer_02`](https://polyhaven.com/a/oak_veneer_02) | diffuse, OpenGL normal, roughness |
| `walnut/` | [`european_walnut_veneer_04`](https://polyhaven.com/a/european_walnut_veneer_04) | diffuse, OpenGL normal, roughness |
| `plaster/` | [`plastered_wall`](https://polyhaven.com/a/plastered_wall) | diffuse, OpenGL normal, roughness |
| `travertine/` | [`marble_01`](https://polyhaven.com/a/marble_01) | diffuse, OpenGL normal, roughness |
| `wool/` | [`poly_wool_herringbone`](https://polyhaven.com/a/poly_wool_herringbone) | diffuse, OpenGL normal, roughness |
| `linen/` | [`rough_linen`](https://polyhaven.com/a/rough_linen) | diffuse, OpenGL normal, roughness |
| `brass/` | [`metal_plate_02`](https://polyhaven.com/a/metal_plate_02) | diffuse, OpenGL normal, roughness |

`marble_01` is used as the available light-stone/travertine-like finish, and
`metal_plate_02` supplies a brushed-metal micro-normal that is tinted as brass
by the material. Diffuse and roughness channels are packed into the diffuse
texture's alpha channel for GPU texture-budget efficiency; the roughness maps
remain separate source files. The downloaded source maps are retained locally
at 1K; only the maps required by the active scene are uploaded to the GPU.

The maps are stored as WebP (diffuse at quality 84, roughness at 80 in
greyscale, normals at 92), re-encoded from the 1K JPEG downloads to cut the
3D library's texture download from about 13 MB to under 4 MB.
