import {useGLTF} from '@react-three/drei'
import {useGroupFacesByCategory} from './GroupFaces' 
import faceDataRaw from '../../public/dragon1_face2label.json' // Use API to load face data
import {useMemo, useState, useCallback} from 'react'
import * as THREE from 'three'
import {ThreeEvent} from '@react-three/fiber'
import { useSegmentedMaterials } from './SegmentedMat'

interface ModelProps {
  [key: string]: any
}

export const SegmentedModel = ({...props}: ModelProps) => {
  const {nodes} = useGLTF('/dragon1.glb') as any // Use API to load model
  const groupedFaces = useGroupFacesByCategory(faceDataRaw)
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null)
  const [clickedCategories, setClickedCategories] = useState<Set<string>>(new Set())

  const {categoryMaterials, categoryIndices, segmentedMesh} = useSegmentedMaterials(
    groupedFaces,
    hoveredCategory,
    clickedCategories,
    nodes.dragon1obj.geometry
  )

  // New: Create a mapping from material index to category name
  const categoryIndexToCategory = useMemo(() => {
    return Object.entries(categoryIndices).reduce((acc, [category, index]) => {
      acc[index] = category
      return acc
    }, {} as {[key: number]: string})
  }, [categoryIndices])

  const segGeometry = useMemo(() => {
    const geom = segmentedMesh.clone()
    // Instead of calling addGroup per face, build groups array for batch assignment
    const groups: THREE.BufferGeometry['groups'] = []
    Object.entries(groupedFaces).forEach(([category, {faceIndices}]) => {
      const index = categoryIndices[category]
      faceIndices.forEach(faceIndex => {
        groups.push({ start: faceIndex * 3, count: 3, materialIndex: index })
      })
    })
    geom.groups = groups
    return geom
  }, [categoryIndices, groupedFaces, segmentedMesh])

  const handlePointerMove = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (event.face) {
      const materialIndex = event.face.materialIndex
      if (typeof materialIndex === 'number') {
        const foundCategory = categoryIndexToCategory[materialIndex] ?? null
        if (foundCategory === hoveredCategory) return // short-circuit
        setHoveredCategory(foundCategory)
        return
      }
    }
    setHoveredCategory(null)
  }, [categoryIndexToCategory, hoveredCategory])

  const handleClick = useCallback((event: ThreeEvent<MouseEvent>) => {
    if (event.face) {
      const materialIndex = event.face.materialIndex
      if (typeof materialIndex === 'number') {
        const foundCategory = categoryIndexToCategory[materialIndex] ?? null
        if (foundCategory && clickedCategories.has(foundCategory)) return // short-circuit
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
  }, [categoryIndexToCategory, clickedCategories])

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

useGLTF.preload('/dragon1.glb') // Use API to load model