Now that we have functional car models on the backend
lets update the socket messages sent to the front end to include

1. enquing a car in a lane so we visually respresent it

2. cars begin crossing the intersection when green

Code that may be helpful:

- server sending the existing mesages here `server/src/index.ts`
- current snapshots being sent of intersection `shared/src/intersection.ts`

AC

- As a user I can see car enqueue events in the browser console with length data, crossing time data
- as a user i can see queues in the browser so that we can visually respresent cars waiting to cross

Follow Rules Defined in `.cursor/rules`
