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
  faceDataRaw: {[key: string]: number}
): GroupedFaces => {
  return useMemo(() => {
    const faceLabels: FaceLabel[] = Object.entries(faceDataRaw).map(
      ([faceIndex, category]) => ({
        faceIndex: parseInt(faceIndex),
        category,
      })
    )

    const groupedFaces: GroupedFaces = {}

    faceLabels.forEach(faceLabel => {
      const {faceIndex, category} = faceLabel
      if (!groupedFaces[category]) {
        groupedFaces[category] = {
          faceIndices: [],
        }
      }
      groupedFaces[category].faceIndices.push(faceIndex)
    })
    return groupedFaces
  }, [faceDataRaw])
}