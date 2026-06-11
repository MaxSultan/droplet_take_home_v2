Main Goal: Model cars arriving at the intersection and traveling through while the light is green.

This is a backend only change. Nothing in the UI should change as a result of this

./shared/src contains all the classes that model the domain.

Here are some specific files that may prove helpful

- shared/src/intersection-controller.ts
- shared/src/lane.ts

Recomended implementation

- a new class should be created that randomly adds cars to lanes
- a car class should represent a car. cars can stop, accelerate through a lane, and colide with other cars (if they do that means our traffic light logic is bad)
- a queue that holds cars should be a property on the Lane class
- time to make it through intersection should be a constant (or variable based on car acceleration and length if we choose to get that detailed)

Acceptance Criteria:

- A lane should be able to have cars added to it, preserve their order, and allow them to exit when the traffic light for the lane is green. Cars exit in a FIFO order
- Cars can be added to a lanes queue when the light is yellow or red, but they should not leave unless they have time to make it through the intersection

Propose a couple of designs and implementations for doing this with tradeoffs listed.

Remember to follow guidelines in
.cursor/rules

Make no mistakes
