import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useLoader } from '@react-three/fiber'
import { TextureLoader } from 'three'

const DISTINCT_COLORS = [
    "#000000", "#FFFF00", "#1CE6FF", "#FF34FF", "#FF4A46", "#008941", "#006FA6", "#A30059",
  "#FFDBE5", "#7A4900", "#0000A6", "#63FFAC", "#B79762", "#004D43", "#8FB0FF", "#997D87",
  "#5A0007", "#809693", "#FEFFE6", "#1B4400", "#4FC601", "#3B5DFF", "#4A3B53", "#FF2F80",
  "#61615A", "#BA0900", "#6B7900", "#00C2A0", "#FFAA92", "#FF90C9", "#B903AA", "#D16100",
  "#DDEFFF", "#000035", "#7B4F4B", "#A1C299", "#300018", "#0AA6D8", "#013349", "#00846F",
  "#372101", "#FFB500", "#C2FFED", "#A079BF", "#CC0744", "#C0B9B2", "#C2FF99", "#001E09",
  "#00489C", "#6F0062", "#0CBD66", "#EEC3FF", "#456D75", "#B77B68", "#7A87A1", "#788D66",
  "#885578", "#FAD09F", "#FF8A9A", "#D157A0", "#BEC459", "#456648", "#0086ED", "#886F4C"
]

const getDistinctColors = (count: number): string[] => {
  if (count > DISTINCT_COLORS.length) {
    console.warn(`Requested ${count} colors but only ${DISTINCT_COLORS.length} are available`)
    return DISTINCT_COLORS
  }
  return DISTINCT_COLORS.slice(0, count)
}

const createMaterial = (color: string) => {
  const threeColor = new THREE.Color(color)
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
  })
}

function generateUVs(geometry: THREE.BufferGeometry) {
  if (!geometry.attributes.uv) {
    const positions = geometry.attributes.position
    const uvData = new Float32Array(positions.count * 2)
    for (let i = 0; i < positions.count; i++) {
      uvData[i * 2 + 0] = positions.getX(i) * 0.5
      uvData[i * 2 + 1] = positions.getZ(i) * 0.5
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvData, 2))
  }
  return geometry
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
