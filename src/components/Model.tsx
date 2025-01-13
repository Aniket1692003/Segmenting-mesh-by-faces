import { useGLTF } from '@react-three/drei'
import { groupFacesByCategory, FaceLabel } from '../utils/GroupFaces'
import faceDataRaw from '../../public/models/dragon1_face2label.json'
import * as THREE from 'three'

interface ModelProps {
  [key: string]: any;
}

export function Model(props: ModelProps) {
  const { nodes, materials } = useGLTF('/models/dragon1.glb') as any

  // Group faces by category
  const faceLabels: FaceLabel[] = Object.entries(faceDataRaw).map(([faceIndex, category]) => ({
    faceIndex: parseInt(faceIndex),
    category
  }))
  const groupedFaces = groupFacesByCategory(faceLabels)

  // Create materials for each category
  const categoryMaterials: { [category: string]: THREE.Material } = {}
  const categoryIndices: { [category: string]: number } = {}
  let materialIndex = 0

  Object.keys(groupedFaces).forEach(category => {
    categoryMaterials[category] = new THREE.MeshStandardMaterial({
      color: new THREE.Color(`hsl(${Math.random() * 360}, 100%, 50%)`), // Random color for each category
    })
    categoryIndices[category] = materialIndex++
  })

  // Apply materials to faces
  const geometry = nodes.dragon1obj.geometry.clone()
  geometry.groups = [] // Clear existing groups

  Object.entries(groupedFaces).forEach(([category, { faceIndices }]) => {
    const index = categoryIndices[category]
    faceIndices.forEach(faceIndex => {
      geometry.addGroup(faceIndex * 3, 3, index)
    })
  })

  return (
    <group {...props} dispose={null}>
      <mesh
        castShadow
        receiveShadow
        geometry={geometry}
        material={Object.values(categoryMaterials)}
      />
    </group>
  )
}

useGLTF.preload('/models/dragon1.glb')