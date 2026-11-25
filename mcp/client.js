import express, { response } from "express"
import dotenv from "dotenv"
dotenv.config()

import { Client } from "@modelcontextprotocol/client"
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio"
import { ChatOpenAI } from "@langchain/openai"
import { tool } from "@langchain/core/tools"
import { describe } from "zod/v4/core"
import { HumanMessage, ToolMessage } from "langchain"

const app = express()

const client = new Client({
    name: "client",
    version: "1.0.0"
})
const ai = new ChatOpenAI({
    model: "gpt-4o-mini"
})

const start = async () => {
    const transport = new StdioClientTransport({
        command: process.execPath,
        args: ["mcp.js"]
    })

    await client.connect(transport)

    const { tools } = await client.listTools()
    // console.log(tools)
    const modelWithTolls = ai.bindTools(
        tools.map((t) => (
            {
                type:"function",
                function:{
                    name:t.name,
                    description:t.description,
                    parameters:t.inputSchema
                }

            }

        ))
    )

    const messages = [new HumanMessage("what is 3+8")]

    const response=await modelWithTolls.invoke(
        messages
    )
    messages.push(response)

    // console.log(response)
    if(response.tool_calls.length){
        const tool = response.tool_calls[0];
        const result=await client.callTool({
            name:tool.name,
            arguments:tool.args
        })
        messages
        .push(
            new ToolMessage({
                content:result.content[0].text,
                tool_call_id:response.tool_calls[0].id
            })
        )

        console.log(result.content[0].text)

    }else{
        console.log(response.content)
    }

    // send Tool Result Back to LLM
    const finalResponse = await modelWithTolls.invoke(messages)
    console.log(finalResponse.content)
    console.log(messages)



}
start()
/* 
1. HumanMessage
       |
       v
2. AIMessage (Tool Call)
       |
       v
3. Tool Execution
       |
       v
4. ToolMessage (Result)
       |
       v
5. Send Complete Messages Again
       |
       v
6. Final AIMessage

 */

app.listen(3000, () => {
    console.log("server is running on port 3000")
})