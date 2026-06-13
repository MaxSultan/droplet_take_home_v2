lets make a plan to fix all tech debt items one at a time and make sure were running tests and verifying in the browser after. then lets look at tackling overengineered solutions and one offs.

Lastly plan to switch to this approach instead of this strange
Event-authoritative + lightweight snapshot: stop sending full queue[]/crossings[]; keep the snapshot for lights/phase only, drive all car motion from events + the client clock. Less bandwidth, but the client becomes responsible for correctness (drift risk).
