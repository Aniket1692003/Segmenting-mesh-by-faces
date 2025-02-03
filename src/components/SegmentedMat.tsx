import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useLoader } from '@react-three/fiber'
import { TextureLoader } from 'three'
import { getDistinctColors} from './DistinctColors'

const createMaterial = (color: string) => {
  const threeColor = new THREE.Color(color);
  return new THREE.MeshStandardMaterial({
    color: threeColor,
    emissive: threeColor,
    emissiveIntensity: 0,
    metalness: 0.5,
    roughness: 0.5,
    side: THREE.DoubleSide,
    userData: {
      originalColor: threeColor.clone(),
      originalEmissive: threeColor.clone()
    }
  });
};

function generateUVs(geometry: THREE.BufferGeometry) {
  if (geometry.index) {
    geometry = geometry.toNonIndexed();
  }
  const positions = geometry.attributes.position;
  const uvData = new Float32Array(positions.count * 2);
  
  const pA = new THREE.Vector3(), pB = new THREE.Vector3(), pC = new THREE.Vector3();
  const cb = new THREE.Vector3(), ab = new THREE.Vector3();

  for (let i = 0; i < positions.count; i += 3) {
    pA.fromBufferAttribute(positions, i);
    pB.fromBufferAttribute(positions, i + 1);
    pC.fromBufferAttribute(positions, i + 2);
    
    cb.subVectors(pC, pB);
    ab.subVectors(pA, pB);
    const normal = new THREE.Vector3().crossVectors(cb, ab).normalize();
    
    let axis = 'xy';
    if (Math.abs(normal.x) >= Math.abs(normal.y) && Math.abs(normal.x) >= Math.abs(normal.z)) {
      axis = 'yz';
    } else if (Math.abs(normal.y) >= Math.abs(normal.x) && Math.abs(normal.y) >= Math.abs(normal.z)) {
      axis = 'xz';
    }
    
    const project = (v: THREE.Vector3) => {
      switch (axis) {
        case 'yz': return new THREE.Vector2(v.y, v.z);
        case 'xz': return new THREE.Vector2(v.x, v.z);
        default:    return new THREE.Vector2(v.x, v.y);
      }
    };

    const uvA = project(pA);
    const uvB = project(pB);
    const uvC = project(pC);

    uvData[(i) * 2 + 0] = uvA.x;
    uvData[(i) * 2 + 1] = uvA.y;
    uvData[(i + 1) * 2 + 0] = uvB.x;
    uvData[(i + 1) * 2 + 1] = uvB.y;
    uvData[(i + 2) * 2 + 0] = uvC.x;
    uvData[(i + 2) * 2 + 1] = uvC.y;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvData, 2));
  return geometry;
}

export function useSegmentedMaterials(
  groupedFaces: Record<string, any>,
  hoveredCategory: string | null,
  clickedCategories: Set<string>,
  geometry: THREE.BufferGeometry
) {
  const segmentedMesh = useMemo(() => {
    return generateUVs(geometry.clone())
  }, [geometry])

  const {categoryMaterials, categoryIndices} = useMemo(() => {
    const materials: {[category: string]: THREE.Material} = {}
    const indices: {[category: string]: number} = {}
    let materialIndex = 0
    
    const categories = Object.keys(groupedFaces)
    const distinctColors = getDistinctColors(categories.length)  // simplified call
    
    categories.forEach((category, index) => {
      materials[category] = createMaterial(distinctColors[index])
      indices[category] = materialIndex++
    })

    return {categoryMaterials: materials, categoryIndices: indices}
  }, [groupedFaces])

  const [albedo, normal, roughness, metalness] = useLoader(TextureLoader, [
    '/textures/dragon-scales_albedo.png',
    '/textures/dragon-scales_normal-ogl.png',
    '/textures/dragon-scales_roughness.png',
    '/textures/dragon-scales_metallic.png'
  ])

  const textures = useMemo(() => {
    const textures = { albedo, normal, roughness, metalness }
    for (const tex of Object.values(textures)) {
      tex.repeat.set(1, 1)
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      tex.flipY = false
    }
    albedo.colorSpace = THREE.SRGBColorSpace
    normal.colorSpace = THREE.LinearSRGBColorSpace
    return textures
  }, [albedo, normal, roughness, metalness])

  useEffect(() => {
    Object.entries(categoryMaterials).forEach(([cat, material]) => {
      if (material instanceof THREE.MeshStandardMaterial) {
        material.emissiveIntensity = hoveredCategory === cat ? 1 : 0
      }
    })
  }, [hoveredCategory, categoryMaterials])

  useEffect(() => {
    Object.entries(categoryMaterials).forEach(([cat, material]) => {
      if (material instanceof THREE.MeshStandardMaterial) {
        if (clickedCategories.has(cat)) {
          material.color.set('#ffffff')
          material.emissive.set('#000000')
          material.map = textures.albedo
          material.normalMap = textures.normal
          material.roughnessMap = textures.roughness
          material.metalnessMap = textures.metalness
          material.envMapIntensity = 1.0
        } else {
          material.color.copy(material.userData.originalColor)
          material.emissive.copy(material.userData.originalEmissive)
          material.map = null
          material.normalMap = null
          material.roughnessMap = null
          material.metalnessMap = null
          material.metalness = 0.5
          material.roughness = 0.5
        }
        material.needsUpdate = true
      }
    })
  }, [clickedCategories, categoryMaterials, textures])

  useEffect(() => {
    return () => {
      Object.values(textures).forEach(tex => tex.dispose())
      Object.values(categoryMaterials).forEach(material => material.dispose())
    }
  }, [textures, categoryMaterials])

  return { 
    categoryMaterials, 
    categoryIndices,
    segmentedMesh 
  }
}
