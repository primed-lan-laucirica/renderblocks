# Rubiks

A local camera, a touchable teacher cube, and a solver for scrambled 2×2, 3×3 and 4×4 cubes. All lessons and full solutions are available immediately.

## Try a physical cube

1. Choose the size and tap **Scan**. Place the tablet upright facing the learner. The front camera sees the back of the cube from the learner's perspective. Settings can switch between those viewpoints.
2. Hold a face square to the lens. Keep the same edge up as you show the front, right, back and left in the unmirrored preview. Return to the first face before tipping the top toward the lens. Return again and tip the bottom toward it. Turn the whole cube between pictures and keep its layers fixed.
3. Check the six thumbnails. **Take** accepts the current reading, including a repeated pattern. The palette can sample individual colors. **Edit** lets you paint stickers or rotate a face. Manual entry is also available under **Lessons**.
4. A valid camera scan opens **Imitate**. Hold the cube slightly on an edge so the camera can see two adjacent faces. Keep the stickers visible and pause briefly after each turn. The large cube holds the target while the little one repeats the motion.
5. A wrong turn brings up an undo demonstration. **My cube** mirrors free play, and **Solve** recalculates the solution from the last confident observation. Use **Scan** if more than one move went unseen. **Match teacher** in Settings explicitly adopts the displayed state and grip when the learner has set up the same position.

**View** changes grip, **Turn** twists a row, and dragging outside the cube always changes grip. **Watch** plays continuously. **Follow** pauses after one turn. **Repeat** loops a sequence. Tap the move counter to choose a single move, a sequence, a stage or the entire solve.

## Model and camera

- State strings store the U R F D L B faces in row order, viewed from outside. The solver learns the 3×3 scheme from the centers. Centerless 2×2 and 4×4 puzzles use the usual six-color scheme with white opposite yellow, green opposite blue and red opposite orange.
- The first layer, middle layer and top layer use deterministic patterns. A 2×2 only needs corner stages. A 4×4 first assembles centers and pairs the edges, with parity taken into account. Every complete plan is replayed and checked before display.
- The camera estimates whole-cube orientation and visible sticker grids. The tracker checks the current state and legal single turns in all 24 grips. A hidden or ambiguous change requires another view. A camera cannot prove a change that has stayed entirely out of sight.
- Video is opt-in. A temporary 256×256 canvas is processed locally. The tile stores no recordings, sends no frames, and requests no microphone. Hiding or leaving the tile stops the video tracks.

Run `pnpm exec vitest run packages/games/rubiks` at the workspace root. The tests generate cube states and synthetic camera images. On a real device, check permission denial and retry, both cameras, the orientation of the teacher, color separation, a wrong turn, a deliberate occlusion, and a regrip during imitation.
