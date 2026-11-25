import express from "express"
import dotenv from "dotenv"
dotenv.config()

import fs  from "fs"
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { QdrantVectorStore } from "@langchain/qdrant";
import { PDFParse } from "pdf-parse";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
const app = express();


const model = new ChatOpenAI({
    model:"gpt-4o-mini"
})

const embeddings= new OpenAIEmbeddings({
    model:"text-embedding-3-large"
})


const vectorStore= await QdrantVectorStore.fromExistingCollection(
    embeddings,
    {
        url:process.env.QDRANT_URL,
        collectionName:"rag-vector",
        apiKey:process.env.QDRANT_API_KEY
    }
)

const upload =async()=>{
    const pdfPath="./RAG_Practice_Dataset_Poetry_and_Writers.pdf"
    const buffer=fs.readFileSync(pdfPath);
    const pdfResult= new PDFParse({data:buffer})

    const result = await pdfResult.getText()

    const text = result.text

    const spilitter= new RecursiveCharacterTextSplitter({
        chunkSize:1000,
        chunkOverlap:200
    })
    const docs = await spilitter.createDocuments([text])
    await vectorStore.addDocuments(docs)
}

const prompt= "Who was William Shakespeare?";

const doc =await vectorStore.similaritySearch(prompt,5)
const context = doc.map((doc)=>(doc.pageContent)).join("/n")

const result = await model.invoke(
    [
        {
            role:"system",
            content:`you are a rag assistant and use this context ${context}`
        },
        {
            role:"user",
            content:prompt
        }
    ]
)
console.log(result.content)





app.listen(4000,()=>{
    console.log("server listen on port 4000")
})