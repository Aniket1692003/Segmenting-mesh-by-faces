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

const areEqual = (prevData: {[key: string]: number}, nextData: {[key: string]: number}) => {
  const prevKeys = Object.keys(prevData)
  const nextKeys = Object.keys(nextData)
  
  if (prevKeys.length !== nextKeys.length) return false
  
  return prevKeys.every(key => prevData[key] === nextData[key])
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
  }, [JSON.stringify(faceDataRaw)]) 
}