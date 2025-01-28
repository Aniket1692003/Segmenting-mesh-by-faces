import {useGLTF} from '@react-three/drei'
import {useGroupFacesByCategory} from './GroupFaces'
import faceDataRaw from '../../public/dragon1_face2label.json' // should be fetched from backend
import * as THREE from 'three'
import {useEffect, useMemo, useState, useCallback} from 'react'
import {ThreeEvent} from '@react-three/fiber'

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

// Add material creation helper
const createMaterial = (color: string) => {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    emissive: new THREE.Color(color),
    emissiveIntensity: 0,
  })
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
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null)

  //Need to generalize this to connect to backend, before merging

  const groupedFaces = useGroupFacesByCategory(faceDataRaw)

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

  // Add pointer event handlers
  const onPointerMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if (event.face) {
      const faceIndex = event.faceIndex !== undefined ? Math.floor(event.faceIndex / 3) : -1
      if (faceIndex === -1) return
      
      // Find which category this face belongs to
      Object.entries(groupedFaces).forEach(([category, {faceIndices}]) => {
        if (faceIndices.includes(faceIndex)) {
          if (hoveredCategory !== category) {
            // Reset previous category
            if (hoveredCategory && categoryMaterials[hoveredCategory]) {
              (categoryMaterials[hoveredCategory] as THREE.MeshStandardMaterial).emissiveIntensity = 0
            }
            // Set new category
            setHoveredCategory(category)
            const material = categoryMaterials[category] as THREE.MeshStandardMaterial
            material.emissiveIntensity = 0.5
          }
        }
      })
    }
  }

  const onPointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if (hoveredCategory && categoryMaterials[hoveredCategory]) {
      (categoryMaterials[hoveredCategory] as THREE.MeshStandardMaterial).emissiveIntensity = 0
      setHoveredCategory(null)
    }
  }

  const handlePointerMissed = () => {
    if (hoveredCategory && categoryMaterials[hoveredCategory]) {
      (categoryMaterials[hoveredCategory] as THREE.MeshStandardMaterial).emissiveIntensity = 0
      setHoveredCategory(null)
    }
  }

  return (
    <group {...props}>
      <mesh
        onPointerMove={onPointerMove}
        onPointerOut={onPointerOut}
        onPointerMissed={handlePointerMissed}
        castShadow
        receiveShadow
        geometry={segGeometry}
        material={Object.values(categoryMaterials)}
      />
    </group>
  )
}

useGLTF.preload('/dragon1.glb')