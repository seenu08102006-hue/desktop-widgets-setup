// Ninety focused lessons arranged in the eight stages requested for the plan.
export const stageDays=[15,31,43,55,67,76,83,90]
export const stageNames=[
 'PYTHON AND PROGRAMMING FOUNDATIONS','MACHINE LEARNING FUNDAMENTALS',
 'DEEP LEARNING FUNDAMENTALS','LLM FUNDAMENTALS','RAG ENGINEERING',
 'AGENTIC AI','FINE-TUNING AND MODEL OPTIMIZATION','PRODUCTION AI AND MLOPS']
export const stageProjects=[
 'Python API and database application','Machine learning prediction application',
 'PyTorch neural network project','LLM chatbot','PDF-based RAG assistant',
 'Tool-using AI agent with memory','Fine-tuned small language model',
 'Production-ready AI application']
export const stageTopics=[
 [
 'Python fundamentals; variables and data types','Operators and control flow','Functions and parameters',
 'Lists and tuples','Sets and dictionaries','Strings and file handling','Exceptions and validation',
 'Modules and packages','Object-Oriented Programming','Iterators and generators',
 'Asynchronous programming','SQL fundamentals','Git and GitHub','REST APIs and JSON',
 'Virtual environments and pip; API and database release'],
 [
 'Introduction to machine learning; supervised and unsupervised learning','NumPy arrays',
 'Pandas tables','Matplotlib and Seaborn','Data cleaning','Exploratory data analysis',
 'Feature engineering','Training and testing datasets','Linear regression','Logistic regression',
 'Decision trees','Random forests','K-Nearest Neighbors','Support Vector Machines; K-Means clustering',
 'Overfitting, underfitting and cross-validation','Model evaluation metrics; scikit-learn pipelines'],
 [
 'Neural networks; artificial neurons and perceptrons','Input, hidden and output layers; weights and biases',
 'Activation functions','Forward propagation','Loss functions','Backpropagation',
 'Gradient descent and optimizers','Batch, epoch and learning rate','Overfitting and regularization',
 'CNN fundamentals','Introduction to PyTorch','Building and training neural networks'],
 [
 'Introduction to large language models; NLP fundamentals','Tokenization','Embeddings and vector representations',
 'Attention mechanism','Self-attention','Positional encoding','Transformer architecture',
 'Encoder and decoder; GPT architecture','Context windows','Temperature and sampling',
 'Prompt engineering','Model inference, LLM APIs and open-source LLMs'],
 [
 'RAG introduction and architecture','Document ingestion and document loaders',
 'Text splitting and chunking','Embedding models','Vector databases with FAISS, ChromaDB and Qdrant',
 'Similarity and semantic search','Hybrid search','Metadata filtering','Reranking',
 'Advanced RAG with LangChain and LlamaIndex','RAG evaluation and retrieval quality',
 'Hallucination reduction; PDF assistant release'],
 [
 'Agentic AI and agents versus chatbots','Tool calling and function calling',
 'Agent planning and reasoning workflows','Short-term and long-term memory',
 'Agent state management and MCP','LangGraph and conditional workflows',
 'Human-in-the-loop and multi-agent systems','Agent evaluation',
 'Error handling, reliability and agent release'],
 [
 'Fine-tuning fundamentals; pre-training versus fine-tuning','Dataset preparation and instruction tuning',
 'Parameter-efficient fine-tuning and LoRA','QLoRA and quantization',
 'Model compression and GPU memory optimization','Hugging Face Transformers and PEFT',
 'Model evaluation and serving'],
 [
 'Production AI architecture; Docker and containerization','FastAPI and cloud deployment',
 'CI/CD; model serving and versioning','Experiment tracking and monitoring',
 'Langfuse, observability and guardrails','Logging, latency and cost optimization',
 'Security, reliability, scalability and final release']]
export const topicNames=stageTopics.flatMap(x=>x)
export const stageFor=(day:number)=>stageDays.findIndex(end=>day<=end)
