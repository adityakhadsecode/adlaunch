export interface ClassificationResult {
  aspectRatio: string; // '1:1' | '4:5' | '9:16' | '16:9' | 'other'
  placementGroup: string; // 'feed' | 'stories' | 'instream' | 'right_column'
}

export function classifyAspectRatio(width: number, height: number): ClassificationResult {
  if (width <= 0 || height <= 0) {
    return { aspectRatio: "1:1", placementGroup: "feed" };
  }

  const ratio = width / height;

  // Tolerance margin for ratio calculations
  const tolerance = 0.05;

  if (Math.abs(ratio - 1.0) <= tolerance) {
    return { aspectRatio: "1:1", placementGroup: "feed" };
  }
  
  if (Math.abs(ratio - 0.8) <= tolerance) {
    return { aspectRatio: "4:5", placementGroup: "feed" };
  }
  
  if (Math.abs(ratio - 0.5625) <= tolerance) {
    return { aspectRatio: "9:16", placementGroup: "stories" };
  }
  
  if (Math.abs(ratio - 1.7778) <= tolerance) {
    return { aspectRatio: "16:9", placementGroup: "instream" };
  }

  // Fallbacks if not exact matches
  if (ratio > 1.2) {
    return { aspectRatio: "16:9", placementGroup: "instream" };
  } else if (ratio < 0.7) {
    return { aspectRatio: "9:16", placementGroup: "stories" };
  } else if (ratio < 0.95) {
    return { aspectRatio: "4:5", placementGroup: "feed" };
  } else {
    return { aspectRatio: "1:1", placementGroup: "feed" };
  }
}
