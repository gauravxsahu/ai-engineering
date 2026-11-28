import { StateGraph, Annotation, MemorySaver, interrupt, Command } from "@langchain/langgraph";

import { ChatOpenAI } from "@langchain/openai";
/* 
User
  |
  v
AI Agent
  |
  v
Generate Email
  |
  v
Human Approval
  |
  +------ Reject
  |         |
  |         v
  |      Stop / Edit
  |
  +------ Approve
            |
            v
       Send Email
            |
            v
        Completed

 */
const model = new ChatOpenAI({
    model: "gpt-4o-mini",

})

const State = Annotation.Root({
    prompt: Annotation(),
    aiResponse: Annotation(),
    approval: Annotation()
})

const generateMessage = async (state) => {
    const response = await model.invoke(
        `generate a professional email for : ${state.prompt}`
    )
    return {
        aiResponse: response.content
    }
}

//human approval node

async function humanApproval(state) {
    const decision = interrupt({
        message: "do you want to send this email",
        generateEmail: state.aiResponse
    })

    return {
        approval: decision
    }
}

async function sendEmail(state) {
    if (state.approval === "approved") {
        console.log("email sent", state.aiResponse)
    } else {
        console("email rejected")
    }

    return {}
}


const graph = new StateGraph(State)
    .addNode("generate", generateMessage)
    .addNode("approval", humanApproval)
    .addNode("send", sendEmail)
    .addEdge("__start__", "generate")
    .addEdge("generate", "approval")
    .addEdge("approval", "send")
    .addEdge("send", "__end__")
    .compile(
        {
            checkpointer: new MemorySaver()
        }
    )

const result = await graph.invoke(
    {
        prompt: "request a meeting with the message"
    },
    {
        configurable: {
            thread_id: "user-101"
        }
    }
)

console.log("workflow paused")

//resume

const finalResult = await graph.invoke(
    new Command({
        resume: "approved"
    }),
    {
        configurable: {
            thread_id: "user-101"
        }
    }
)

console.log(finalResult)

/* 
real word workflow

              REACT FRONTEND
                    |
                    | User Request
                    v
              EXPRESS BACKEND
                    |
                    v
                LANGGRAPH
                    |
                    v
             AI GENERATES EMAIL
                    |
                    v
               interrupt()
                    |
                    v
             WORKFLOW PAUSED
                    |
                    v
          BACKEND RETURNS RESPONSE
                    |
                    v
              REACT FRONTEND
                    |
                    v
          HUMAN APPROVAL UI
          +-------------------+
          |                   |
          | Generated Email   |
          |                   |
          | [Approve] [Reject]|
          +-------------------+
                    |
              Human Decision
                    |
                    v
              EXPRESS BACKEND
                    |
                    v
           Command({ resume })
                    |
                    v
             LANGGRAPH RESUMES
                    |
              +-----+-----+
              |           |
           Approved     Rejected
              |           |
              v           v
          Send Email    Stop */