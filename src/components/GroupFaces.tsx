import {useMemo} from 'react'

export interface FaceLabel {
  faceIndex: number
  category: number
}

interface GroupedFaces {
  [category: string]: {
    faceIndices: number[]
  }
}

export const useGroupFacesByCategory = (
  faceDataRaw: { [key: string]: number }
): GroupedFaces => {
  return useMemo(() => {
    if (!Object.keys(faceDataRaw).length) return {}
    const groupedFaces: GroupedFaces = Object.entries(faceDataRaw).reduce(
      (acc, [faceIndexStr, category]) => {
        const faceIndex = parseInt(faceIndexStr)
        if (!acc[category]) {
          acc[category] = { faceIndices: [] }
        }
        acc[category].faceIndices.push(faceIndex)
        return acc
      },
      {} as GroupedFaces
    )
    return groupedFaces
  }, [faceDataRaw])
}