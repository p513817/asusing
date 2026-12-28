import {gsap} from 'gsap'
import {CustomEase} from 'gsap/CustomEase'

gsap.registerPlugin(CustomEase)
const enter=CustomEase.create('surfaceEnter','0.215,0.61,0.355,1')
const leave=CustomEase.create('surfaceLeave','0.33,0.17,0.67,0.5')
const active=new WeakMap<HTMLDialogElement,{dismiss:(value?:string)=>void;reset:()=>void}>()

// Native modality and focus restoration stay in place until dismissal finishes.
export function dismissDialog(node:HTMLDialogElement|null,value?:string){
  if(!node?.open)return
  const motion=active.get(node)
  if(motion)motion.dismiss(value)
  else node.close(value)
}
export function resetDialogMotion(node:HTMLDialogElement){
  active.get(node)?.reset()
}

export function enterDialog(node:HTMLDialogElement){
  resetDialogMotion(node)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  if(!node.open||reduced.matches)return
  const initial={scale:.97,opacity:0}
  let closing=false
  let result:string|undefined
  const ctx=gsap.context(()=>{
    gsap.fromTo(node,initial,{
      scale:1,opacity:1,duration:.4,ease:enter,clearProps:'opacity,transform'
    })
  },node)
  function onClose(){if(!node.open)reset()}
  function reset(){
    if(!active.has(node))return
    active.delete(node)
    reduced.removeEventListener('change',finish)
    node.removeEventListener('close',onClose)
    delete node.dataset.dismissing
    ctx.revert()
  }
  function finish(){
    reset()
    if(closing&&node.open)node.close(result)
  }
  function dismiss(value?:string){
    if(closing)return
    closing=true
    result=value
    node.dataset.dismissing=''
    ctx.add(()=>{
      gsap.to(node,{...initial,overwrite:'auto',duration:.2,ease:leave,onComplete:finish})
    })
  }
  active.set(node,{dismiss,reset})
  node.addEventListener('close',onClose)
  reduced.addEventListener('change',finish)
}
