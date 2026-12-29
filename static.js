// GitHub Pages serves public/ at its repository path. Vite mounts it at /.
export const publicRoot=import.meta.env.MODE==='pages'?'/public':''
