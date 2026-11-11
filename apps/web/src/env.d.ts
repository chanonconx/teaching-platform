// Vite `?worker` imports (vite/client types are not resolvable through pnpm's strict node_modules)
declare module '*?worker' {
  const WorkerCtor: new () => Worker;
  export default WorkerCtor;
}
