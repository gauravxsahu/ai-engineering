import express from "express"
import { ChatOpenAI } from "@langchain/openai"
import dotenv from "dotenv"
import {z} from "zod"
import { tool } from "langchain"
import { ToolNode } from "@langchain/langgraph/prebuilt"
import { MessagesAnnotation, StateGraph } from "@langchain/langgraph"


dotenv.config()

const app =express()

/* LangGraph, Annotation is a built-in utility used to 
define the Graph State schema.
import { Annotation } from "@langchain/langgraph";

const State = Annotation.Root({
    question: Annotation(),
    answer: Annotation(),
}); 

One important feature is that you can define reducers.

Reducers decide how new values update existing state values.

Example:
const State = Annotation.Root({
    messages: Annotation({
        reducer: (current, update) => [...current, ...update],
        default: () => [],
    }),
});

Here, new messages are appended instead of replacing existing messages

Annotation	Defines individual state fields
Annotation.Root()	Creates the graph state schema
Reducer	Controls how state updates
Default	Provides initial state values


Is Annotation mandatory?
No. LangGraph also supports defining state using Zod schemas.

For example:
import { z } from "zod";
import { StateGraph } from "@langchain/langgraph";

const State = z.object({
    question: z.string(),
    answer: z.string(),
});


In LangGraph, MessagesAnnotation is a built-in pre-defined state annotation specifically designed to manage chat messages.

You don't need to manually define the messages field, reducer, or default value.
1. Import MessagesAnnotation
import { MessagesAnnotation } from "@langchain/langgraph";

2. Use it in StateGraph
import {
    StateGraph,
    MessagesAnnotation
} from "@langchain/langgraph";

const graph = new StateGraph(MessagesAnnotation);

Here, MessagesAnnotation tells LangGraph:
- Our graph has a messages state field.
- The messages field stores conversation messages.
- Use the built-in message reducer to manage message updates.
- Initialize messages with an empty array.

its important features:
Feature	Purpose
messages	Stores conversation messages
reducer	Handles adding and updating messages
default	Initializes an empty messages array
messagesStateReducer	Handles message updates, including message IDs


*/
/* 
const tool1 = tool(
    ({a,b})=>{
        return a+b
    },
    {
        name:"addition_tool",
        description:"use this tool for addtion two numbers",
        schema:z.object({
            a:z.number(),
            b:z.number()
        })
    }
)

const tools=[tool1];
const model = new ChatOpenAI({
    model:"gpt-4o-mini"
}).bindTools(tools)

const toolNode = new ToolNode(tools)

const agent= async(state)=>{
    const result = await model.invoke(
        state.messages
    )
return {
    messages:[result]
}
}

const shouldContinue =async(state)=>{
    if(state.messages.at(-1).tool_calls.length>0){
        return "tool_node"
    }else{
        return "__end__"
    }
    
}

const graph=new StateGraph(MessagesAnnotation)
.addNode("agent",agent)
.addNode("tool_node",toolNode)
.addEdge("__start__","agent")
.addConditionalEdges("agent",shouldContinue)
.addEdge("tool_node","agent")
.compile()

const result = await graph.invoke(
    {
        messages:[
            {
                role:"user",
                content:"top 5 novel for life "
            }
        ]
    }
) 

console.log(result.messages) */
//comment for understand state
/*
state esa dikhta hai jab messageannonation put kari hai
 {
    messages: []
}
ye messages update hota haia rhta workflow ke sath sath
ex  -
state = {
    messages: [
        HumanMessage("What is 10 + 20?")
    ]
};  is tarah 

Remember: MessagesAnnotation handles message updates, while HumanMessage, AIMessage and ToolMessage identify the message roles.
---> esa dikhta hai
{
    messages: [
        HumanMessage("What is 10 + 20?"),

        AIMessage({
            tool_calls: [...]
        }),

        ToolMessage({
            content: "30"
        }),

        AIMessage({
            content: "The answer is 30."
        })
    ]
}
 */
//comment end

// manually annonation use karna
/* 
import "dotenv/config";

import { Annotation, StateGraph } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";

import {
    HumanMessage,
    AIMessage
} from "@langchain/core/messages";


// ==========================================
// 1. CUSTOM REDUCER
// ==========================================

// current = Existing messages in State
// update  = New messages returned by node
//
// Combine old and new messages.

const myReducer = (current, update) => {

    return [...current, ...update];

};


// ==========================================
// 2. DEFINE STATE USING ANNOTATION
// ==========================================

const State = Annotation.Root({

    messages: Annotation({

        reducer: myReducer,

        default: () => []

    })

});


// ==========================================
// 3. INITIALIZE LLM
// ==========================================

const model = new ChatOpenAI({

    model: "gpt-4o-mini",

    temperature: 0.7

});


// ==========================================
// 4. CREATE CHATBOT NODE
// ==========================================

// LangGraph automatically passes current State.
//
// state.messages contains existing conversation.
//
// model.invoke() sends messages to the LLM.
//
// LLM returns an AIMessage.
//
// We return that AIMessage as a State update.
//
// LangGraph calls our custom reducer to append it.

const chatbot = async (state) => {

    console.log("\nCurrent State:", state.messages);

    const response = await model.invoke(state.messages);

    return {

        messages: [response]

    };

};


// ==========================================
// 5. BUILD GRAPH
// ==========================================

const graph = new StateGraph(State)

    .addNode("chatbot", chatbot)

    .addEdge("__start__", "chatbot")

    .addEdge("chatbot", "__end__")

    .compile();


// ==========================================
// 6. INVOKE GRAPH
// ==========================================

const result = await graph.invoke({

    messages: [

        new HumanMessage("Hi, my name is Gaurav.")

    ]

});


// ==========================================
// 7. PRINT FINAL STATE
// ==========================================

console.log("\nFinal Conversation:");

result.messages.forEach((message) => {

    console.log({
        role: message.getType(),
        content: message.content
    });

});
 */


//using zod
/* 
import "dotenv/config";

import { z } from "zod";

import { ChatOpenAI } from "@langchain/openai";

import { StateGraph } from "@langchain/langgraph";

import {
    HumanMessage,
    AIMessage
} from "@langchain/core/messages";


// ==========================================
// 1. DEFINE STATE USING ZOD
// ==========================================

const State = z.object({

    messages: z.array(
        z.custom()
    ).default([])

});


// ==========================================
// 2. INITIALIZE LLM
// ==========================================

const model = new ChatOpenAI({

    model: "gpt-4o-mini",

    temperature: 0.7

});


// ==========================================
// 3. CREATE CHATBOT NODE
// ==========================================

const chatbot = async (state) => {

    console.log("Current State:", state.messages);

    const response = await model.invoke(state.messages);

    return {

        messages: [
            ...state.messages,
            response
        ]

    };

};


// ==========================================
// 4. BUILD GRAPH
// ==========================================

const graph = new StateGraph(State)

    .addNode("chatbot", chatbot)

    .addEdge("__start__", "chatbot")

    .addEdge("chatbot", "__end__")

    .compile();


// ==========================================
// 5. INVOKE GRAPH
// ==========================================

const result = await graph.invoke({

    messages: [
        new HumanMessage("Hi, my name is Gaurav.")
    ]

});


// ==========================================
// 6. PRINT RESULT
// ==========================================

console.log(result.messages);

 */

/* 
subgraph

   ->readme file
 */


   //short term memory and long term memory

/* 
Short-Term Memory in LangGraph – Implementation


First, understand the concept:
What is Short-Term Memory?
Short-term memory allows an AI agent to remember previous messages within the same conversation.

For example:
User: My name is Gaurav.
AI: Nice to meet you, Gaurav!

User: I am learning LangGraph.
AI: That's great!

User: What is my name?
AI: Your name is Gaurav.

workflow-


       User Message
             |
             v
        LangGraph
             |
             v
       Checkpointer
             |
             v
      Load Chat History
             |
             v
        Call LLM
             |
             v
       AI Response
             |
             v
      Update Chat History
             |
             v
        Save State



        import "dotenv/config";

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

import {
    StateGraph,
    MessagesAnnotation,
    START,
    END,
    MemorySaver
} from "@langchain/langgraph";

// 1. Initialize LLM
const model = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    temperature: 0
});

// 2. Create Checkpointer
const checkpointer = new MemorySaver();

// 3. Create Node
async function chatNode(state) {

    // Previous messages + current message
    const response = await model.invoke(state.messages);

    // Return AI response
    return {
        messages: [response]
    };
}

// 4. Create Graph
const graph = new StateGraph(MessagesAnnotation)
    .addNode("chat", chatNode)
    .addEdge(START, "chat")
    .addEdge("chat", END);

// 5. Compile graph with memory
const app = graph.compile({
    checkpointer
});

// 6. Create conversation ID
const config = {
    configurable: {
        thread_id: "user-101"
    }
};

// 7. First conversation
const response1 = await app.invoke(
    {
        messages: [
            {
                role: "user",
                content: "My name is Gaurav."
            }
        ]
    },
    config
);

console.log("AI:", response1.messages.at(-1).content);

// 8. Second conversation (same thread)
const response2 = await app.invoke(
    {
        messages: [
            {
                role: "user",
                content: "What is my name?"
            }
        ]
    },
    config
);

console.log("AI:", response2.messages.at(-1).content);

explanin imp point
MemorySaver
const checkpointer = new MemorySaver();

It saves the graph's state after execution.

thread_id	->

Identifies a conversation

longterm memory baki hai bookmarks me hai and short term memory production bi baki hai abi documantation me bi haia and save hai sab bookmarks me

 */





//concept-human in the loop

// HITL.js  file me hai 









app.listen(3000,()=>{
    console.log("server is running port 3000")
})