import faceDataRaw from '../../public/models/dragon1_face2label.json'
import * as THREE from 'three'

interface FaceDataRaw {
    [key: string]: number;
  }
  
  const typedFaceDataRaw: FaceDataRaw = faceDataRaw;
    
  export interface FaceLabel {
    faceIndex: number;
    category: number;
  }
  
  interface GroupedFaces {
    [category: string]: {
      faceIndices: number[];
    };
  }
  
  export function groupFacesByCategory(faceLabels: FaceLabel[]): GroupedFaces {
    const groupedFaces: GroupedFaces = {};
  
    faceLabels.forEach(faceLabel => {
      const { faceIndex, category } = faceLabel;
      if (!groupedFaces[category]) {
        groupedFaces[category] = {
          faceIndices: []
        };
      }
      groupedFaces[category].faceIndices.push(faceIndex);
    });
  
    return groupedFaces;
  }