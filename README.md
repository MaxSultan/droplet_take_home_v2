# Code Challenges

We want to see that you can write great code and build excellent things. Whiteboard coding live in front of strangers is stressful and doesn't match how we actually work. Instead, we're sending you a small code challenge. You can pick from [`INTERSECTION.md`](./INTERSECTION.md) or [`WEBHOOK_DELIVERY.md`](./WEBHOOK_DELIVERY.md).

Use whatever language and tech stack you're most comfortable with.

Spend between two and six hours on this.

Just like in real life, you can use the internet. **Do not** use someone else's solution. Use good judgement. Googling how to read in a file is fine. Googling general approaches to understand the solution space is fine. Googling for someone's solution or just copy-pasting LLM output is not fine.

The goal is to see how you write code and build things. Can you decide on and implement an algorithm? What data structures do you use? Do you have good taste and judgement? Where do you invest time polishing the user experience? How do you organize your code? What parts of the problem seem most important to solve first?

## LLM Use

Droplet uses LLMs to do [great software engineering](https://jamison.dance/02-02-2026/software-engineering-with-llms). You should too! Don't just copy-paste the spec to a robot and submit the output. Your use of LLMs should enable you to get more done and build a better solution. It should be better, faster, show more taste, or in some way benefit users. Use the added capacity the robots provide to produce better technical output and better user outcomes.

**Include the transcript** of your session along with your submission. Good use of AI is a skill. Show off that skill! If you use LLMs and don't include the transcripts we'll assume you didn't read this section carefully enough.

## Rubric

We'll evaluate submissions on the following criteria:

- Does it work?
- Does it demonstrate good taste?
- Does it implement the features you decided to tackle?
- Is it high quality and polished?
- Did you communicate clearly in the README?
- Is the code easy to understand and modify?
- Does it demonstrate great LLM-assisted software engineering?

## Instructions For Submission

Please email [gabby@droplet.io](mailto:gabby@droplet.io) and [jamison@droplet.io](mailto:jamison@droplet.io) a .zip or a link to a source code repository containing your code. Include a `README.md` file with notes on how to run your code, your design thoughts, transcripts of LLM sessions, etc.

Please email us if anything in the instructions is confusing. We've tried to leave space for creativity and problem-solving, but we also don't want you becoming frustrated or stuck.

Good luck!

# Notes

I decided to tackle the first 3 features of INTERSECTION.md

- Create a traffic signal whose lights change on a timer.
- Model cars arriving at the intersection and traveling through while the light is green.
- Make the left-hand turn lights on opposite sides of the intersection turn green at the same time, letting cars safely turn left. Make sure the "straight" lights are red. You don't want any accidents!

I wasnt quite sure how much of this exercise should be the LLM vs me doing it on my own, hopefully i did the right thing -- esentially pair programming with the LLM.

# Architecture

Backend: Node.js w/ Typescript
Client: vanilla TS, canvas, Pixie.js
Communication Protocol: Websockets -

You can view, the main ideas for prompts in `./prompts` there are some minor follow ups i did directly with the LLM but those are caputred in the `LLM_LOG.md`

# Installation

1. clone down the project
2. install necessary packages - `npm i`
3. run dev server `npm run dev`
4. open client in browser `http://localhost:5173/`

# Design Thoughts

I thought this problem would be a little more complex than the webhook so i went with the intersection

1. Why websockets? needed real time communication, could have used SSE, but websockets allowed me to do thing in development like a debug mode where i was able to pause the car-spawner and dig into the data
2. The backend is the source of truth and the frontend should only read and represent backend state
3. Impossible states should be made impossible - i make a explicit list of the traffic light phases and the lanes that map to each light. this simplified the config of trafic lights and eliminated invariants.
4. SOLID principles
5. Classes should have one reason to change
6. on the backend were using both a snapshot of the traffic intersection and a event based model of cars being enqueued and crossing. In the current code, I would say this is bad planning, but going forward if you wanted to have more confidence that the displayed UI matches the state, you could use the lane queues in the snapshot to verify that the events were agregated correctly, so i left it like this
