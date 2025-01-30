import {useGLTF} from '@react-three/drei'
import {useGroupFacesByCategory} from './GroupFaces'
import faceDataRaw from '../../public/dragon1_face2label.json' // should be fetched from backend
import * as THREE from 'three'
import {useEffect, useMemo, useState, useCallback} from 'react'
import {ThreeEvent} from '@react-three/fiber'
import {TextureLoader} from 'three'

// Pre-computed list of maximally distinct colors
const DISTINCT_COLORS = [
  "#000000", "#FFFF00", "#1CE6FF", "#FF34FF", "#FF4A46", "#008941", "#006FA6", "#A30059",
  "#FFDBE5", "#7A4900", "#0000A6", "#63FFAC", "#B79762", "#004D43", "#8FB0FF", "#997D87",
  "#5A0007", "#809693", "#FEFFE6", "#1B4400", "#4FC601", "#3B5DFF", "#4A3B53", "#FF2F80",
  "#61615A", "#BA0900", "#6B7900", "#00C2A0", "#FFAA92", "#FF90C9", "#B903AA", "#D16100",
  "#DDEFFF", "#000035", "#7B4F4B", "#A1C299", "#300018", "#0AA6D8", "#013349", "#00846F",
  "#372101", "#FFB500", "#C2FFED", "#A079BF", "#CC0744", "#C0B9B2", "#C2FF99", "#001E09",
  "#00489C", "#6F0062", "#0CBD66", "#EEC3FF", "#456D75", "#B77B68", "#7A87A1", "#788D66",
  "#885578", "#FAD09F", "#FF8A9A", "#D157A0", "#BEC459", "#456648", "#0086ED", "#886F4C"
  // Add more colors as needed
]

// Modify the createMaterial helper
const createMaterial = (color: string) => {
  const threeColor = new THREE.Color(color)
  const mat = new THREE.MeshStandardMaterial({
    color: threeColor,
    emissive: threeColor,
    emissiveIntensity: 0,
    metalness: 0.5,
    roughness: 0.5,
    side: THREE.DoubleSide // Add this to make textures visible from both sides
  })
  // Store original values in userData
  mat.userData.originalColor = threeColor.clone()
  mat.userData.originalEmissive = threeColor.clone()
  return mat
}

const getDistinctColors = (count: number): string[] => {
  if (count > DISTINCT_COLORS.length) {
    console.warn(`Requested ${count} colors but only ${DISTINCT_COLORS.length} are available`)
    return DISTINCT_COLORS
  }
  return DISTINCT_COLORS.slice(0, count)
}

interface ModelProps {
  [key: string]: any
}

export const SegmentedModel = ({...props}: ModelProps) => {
  const {nodes, materials} = useGLTF('/dragon1.glb') as any
  
  // Add texture loading
  const textures = useMemo(() => {
    const loader = new TextureLoader()
    const loadedTextures = {
      albedo: loader.load('/textures/dragon-scales_albedo.png'),
      normal: loader.load('/textures/dragon-scales_normal-ogl.png'),
      roughness: loader.load('/textures/dragon-scales_roughness.png'),
      metalness: loader.load('/textures/dragon-scales_metallic.png'),
    }
    
    // Configure all textures
    Object.values(loadedTextures).forEach(texture => {
      texture.repeat.set(1, 1)
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.flipY = false // Try this if textures appear inverted
    })
    
    loadedTextures.albedo.colorSpace = THREE.SRGBColorSpace
    loadedTextures.normal.colorSpace = THREE.LinearSRGBColorSpace
    
    return loadedTextures
  }, [])

  //Need to generalize this to connect to backend, before merging

  const groupedFaces = useGroupFacesByCategory(faceDataRaw)

  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null)
  const [clickedCategories, setClickedCategories] = useState<Set<string>>(new Set())

  // Create materials for each category
  const {categoryMaterials, categoryIndices} = useMemo(() => {
    const materials: {[category: string]: THREE.Material} = {}
    const indices: {[category: string]: number} = {}
    let materialIndex = 0
    
    const categories = Object.keys(groupedFaces)
    const distinctColors = getDistinctColors(categories.length)

    categories.forEach((category, index) => {
      materials[category] = createMaterial(distinctColors[index])
      indices[category] = materialIndex++
    })

    return {categoryMaterials: materials, categoryIndices: indices}
  }, [groupedFaces])

  // Apply materials to faces
  const segGeometry = useMemo(() => {
    const geom = nodes.dragon1obj.geometry.clone()

    // Check if geometry has UVs
    if (!geom.attributes.uv) {
      const positions = geom.attributes.position
      const uvData = new Float32Array(positions.count * 2)
      // Simple planar projection
      for (let i = 0; i < positions.count; i++) {
        uvData[i * 2 + 0] = positions.getX(i) * 0.5
        uvData[i * 2 + 1] = positions.getZ(i) * 0.5
      }
      geom.setAttribute('uv', new THREE.BufferAttribute(uvData, 2))
    }

    geom.groups = [] // Clear existing groups

    Object.entries(groupedFaces).forEach(([category, {faceIndices}]) => {
      const index = categoryIndices[category]
      faceIndices.forEach(faceIndex => {
        geom.addGroup(faceIndex * 3, 3, index)
      })
    })

    return geom
  }, [categoryIndices, groupedFaces, nodes.dragon1obj.geometry]) // Need to change this to connect to backend

  useEffect(() => {
    return () => {
      Object.values(categoryMaterials).forEach(material => material.dispose())
    }
  }, [categoryMaterials]) // Added dispose to avoid memory leak

  // Highlight the hovered group by toggling emissiveIntensity
  useEffect(() => {
    Object.entries(categoryMaterials).forEach(([cat, material]) => {
      if (material instanceof THREE.MeshStandardMaterial) {
        material.emissiveIntensity = hoveredCategory === cat ? 1 : 0
      }
    })
  }, [hoveredCategory, categoryMaterials])

  // Replace the PBR effect with fixed version
  useEffect(() => {
    Object.entries(categoryMaterials).forEach(([cat, material]) => {
      if (material instanceof THREE.MeshStandardMaterial) {
        
        if (clickedCategories.has(cat)) {
          material.map = textures.albedo
          material.normalMap = textures.normal
          material.roughnessMap = textures.roughness
          material.metalnessMap = textures.metalness
          material.envMapIntensity = 1.0
        } else {
          // Reset to original state but keep color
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

  // Add texture cleanup
  useEffect(() => {
    return () => {
      Object.values(textures).forEach(texture => texture.dispose())
    }
  }, [textures])

  // Determine which category is hovered from materialIndex
  const handlePointerMove = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (event.face) {
      const materialIndex = event.face.materialIndex
      if (typeof materialIndex === 'number') {
        const foundCategory = Object.entries(categoryIndices)
          .find(([_, idx]) => idx === materialIndex)?.[0] ?? null
        setHoveredCategory(foundCategory)
        return
      }
    }
    setHoveredCategory(null)
  }, [categoryIndices])

  // Determine which category is clicked
  const handleClick = useCallback((event: ThreeEvent<MouseEvent>) => {
    if (event.face) {
      const materialIndex = event.face.materialIndex
      if (typeof materialIndex === 'number') {
        const foundCategory = Object.entries(categoryIndices)
          .find(([_, idx]) => idx === materialIndex)?.[0] ?? null
        if (foundCategory) {
          setClickedCategories(prev => {
            const next = new Set(prev)
            next.has(foundCategory) ? next.delete(foundCategory) : next.add(foundCategory)
            return next
          })
          return
        }
      }
    }
    setClickedCategories(new Set())
  }, [categoryIndices])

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
          // Revert to original color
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

  return (
    <group {...props}>
      <mesh
        castShadow
        receiveShadow
        geometry={segGeometry}
        material={Object.values(categoryMaterials)}
        onPointerMove={handlePointerMove}
        onPointerOut={() => setHoveredCategory(null)}
        onClick={handleClick}
      />
    </group>
  )
}

useGLTF.preload('/dragon1.glb')