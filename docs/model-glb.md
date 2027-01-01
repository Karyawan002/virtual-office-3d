# Mengganti model dengan GLB dari Blender / Sketchfab
1. Export model dari Blender sebagai glTF Binary (.glb), atau unduh GLB berlisensi bebas dari Sketchfab.
2. Taruh di client/public/models/, misalnya avatar.glb dan kantor.glb.
3. Muat dengan Drei:
```tsx
import { useGLTF, useAnimations } from "@react-three/drei";
function AvatarGLB() {
  const { scene, animations } = useGLTF("/models/avatar.glb");
  const { actions } = useAnimations(animations, scene);
  // actions["Walk"]?.play(); actions["Wave"]?.play();
  return <primitive object={scene} scale={1} />;
}
useGLTF.preload("/models/avatar.glb");
```
4. Ganti isi Avatar3D.tsx / Office.tsx dengan komponen GLB tersebut.
   Pertahankan nama animasi Walk/Run/Sit/Wave/Clap/ThumbsUp/Typing dari Blender.
5. Tekstur PBR 2K-4K: taruh di client/public/textures/, pasang sebagai
   map/normalMap/roughnessMap pada meshStandardMaterial.
