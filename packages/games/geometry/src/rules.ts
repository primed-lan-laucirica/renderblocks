// Euclid, Elements I (Heiberg numbering) and Tarski's CE₂, two ways
// to describe a flat plane. These are examples of assumptions, not proofs.
export const rules = [
  ['Join two points', 'Move the end of the line.', 'Any two points can be joined by a straight segment.'],
  ['Keep going', 'Pull the end past the blue dot.', 'A finite straight segment can continue as far as we like in the same direction.'],
  ['Draw a circle', 'Stretch the radius.', 'Choose a center and any positive radius. All points at that distance make a circle.'],
  ['Right angles', 'Turn one corner. Both stay 90°.', 'All right angles have the same size.'],
  ['Parallel lines', 'Tilt the top rail. Which way will they meet?', 'When a line crosses two lines and the inside angles on one side sum to less than 180°, the extended lines meet on that side.'],
  ['Same length', 'Stretch the middle bar. Compare the other two.', 'Two quantities equal to the same quantity are equal to each other.'],
  ['Add the same', 'Add a block to both rows.', 'Adding equal amounts to equal amounts gives equal totals.'],
  ['Take away', 'Slide left to take blocks away.', 'Subtract equal amounts from equal amounts. The remainders are equal.'],
  ['A perfect fit', 'Slide the triangle over its twin.', 'Figures that match exactly when superimposed are equal in size and shape.'],
  ['Part and whole', 'Grow the blue part. Watch the whole.', 'A whole length exceeds each proper part when the remaining length is positive.'],
  ['Go both ways', 'Compare A to B with B to A.', 'Reversing a segment leaves its length unchanged. AB = BA.'],
  ['Compare three', 'Change the shared length.', 'If AB = CD and AB = EF, then CD = EF. Here equality of segments means equal length.'],
  ['Zero length', 'Move B all the way to A.', 'If AB is as short as a segment from C to C, then A and B are the same point.'],
  ['Copy a length', 'Drag the end of the top bar. See its copy start at A.', 'Given Q, A and a length BC, there is an X with A between Q and X and AX = BC. Between includes endpoints.'],
  ['Five segments', 'Move the peak. Compare the gold sides.', 'In two copies with A, B, C in order and A distinct from B, matching AB, BC, AD and BD forces CD to match. D is the peak.'],
  ['Between', 'Put B between A and itself.', 'If B lies between A and A, then B must be A.'],
  ['Crossing paths', 'Slide a dot on the triangle. Find the crossing.', 'Inner Pasch. For P between A and C and Q between B and C, segments PB and QA share a point.'],
  ['Off the line', 'Lift a point to make a triangle.', 'There exist three points that do not all lie on one straight line.'],
  ['Equal distances', 'Keep the two arms equal. Where can the dot go?', 'For distinct A and B, any three points each equally far from A and B lie on one line.'],
  ['Across the rays', 'Slide T along the middle ray. Watch X and Y.', 'If D is between A and T and also between B and C, with A distinct from D, we can find X beyond or at B from A and Y beyond or at C from A with T between X and Y.'],
  ['No gaps', 'Slide the boundary between two colors.', 'Continuity scheme. For any two definable sets U and V, if some A puts each u in U between A and every v in V, there is a point between every such u and v.']
] as const

export function family(i: number) {
  if (i < 5) return 'Euclid · Postulate ' + (i+1)
  if (i < 10) return 'Euclid · Common notion ' + (i-4)
  return 'Tarski · ' + (i-9)
}
