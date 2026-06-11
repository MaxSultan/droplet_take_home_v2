Car UI

Aceptance criteria:

- When a car is queued is should drive from the edge of the canvas to the approach brake line (quickly, were kind of cheating the queue here)
- Cars should appear to be driving up to the intersection and stopping if they cant make it through the intersection in the available time
- Cars should continut driving after they clear the intersection until they are offscreen (UI only - the backend state doesnt exist after a car makes it through the intersection)
- Cars should never pass through another car
- Traffic signals should appear on top of cars (higher z-index)
- cars turning left should make a -90 degree turn and (likely a backend update here as were changing the amount of time in the intersection too)
- cars turning right should make a 90 degree turn and visually end up in an outgoing lane other than the one they started in
- we can remove the arrows on top of lanes now
- Cars turning right can go when the respoective through/straight light is green

| Turn direction | South                    | North                    | East                      | West                      |
| -------------- | ------------------------ | ------------------------ | ------------------------- | ------------------------- |
| Right turn     | West bound outgoing lane | East bound outgoing lane | South bound outgoing lane | North bound outgoing lane |
| Left Turn      | East bound outgoing lane | West bound outgoing lane | Noth bound outgoing lane  | South bound outgoing lane |

Code

- Client side code is located in `./client/`
- Domain model code is located in `shared/`
