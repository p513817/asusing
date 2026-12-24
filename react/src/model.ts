type Action = () => void
export type Scope = {name:string; tone:number}
export type Tag = {tentative?:boolean;conflict?:boolean;type:string; scope:Scope}
export type Lesson = Tag & {
  i:number; date:string; hours:string; title:string; form:string; scheduleRows:string
  absent:boolean; past:boolean; live:boolean; open:Action
}
export type Login = {kind:'login'; art:string; login:(user:string,pass:string)=>string}
export type Home = {
  next?:{title:string;detail:string};kind:'home'; today:string; name:string; reminder:string; summary:[string,string,Action|null][]; all:Action
  tasks:{title:string; label:string; due:string; action:Action}[]
  news:{unread:boolean; date:string; category:string; title:string; open:Action}[]
}
export type Courses = {kind:'courses'; lessons:Lesson[]}
export type Calendar = {
  plan?:(date:string)=>{course:Action;event:Action;pick:Action;items:{id:string;time:string;group:string;title:string;open:Action}[]}
  filters?:import('./ScheduleFilters').ScheduleFiltersProps;kind:'calendar'; months:string[]; offset:number; index:number; today:number
  openNearest:Action; choose:(day:number)=>void; change:(month:number)=>void; bind:Action
  days:{num:number; date:string; tags:Tag[]; nearest:boolean; today:boolean; expired:boolean; closed:boolean}[]
}
type ActivityBase = {date:string;id:string;title:string;scope:Scope;caption:string;variant:string;className:string;art?:string;info:string}
export type MemberActivity = ActivityBase & {open:Action|null;status:string;summary:string[];joined?:boolean;links?:never}
export type ActivityCardModel = MemberActivity | (ActivityBase & {links:string;open?:never})
export type Events = {
  kind:'events'; tab:number; counts:number[]; cards:MemberActivity[]
  filter:(tab:number)=>void
}
export type ManagedEvents = {kind:'managedEvents';header:string;cards:ActivityCardModel[];bulk:string}
export type View = Login | Home | Courses | Calendar | Events | ManagedEvents | {kind:'admin';html:string}
type Scene = {id:string;label:string;date:string;hint:string}
export type Playground = {
  scene:Scene; scenes:Scene[]; current:string
  members:{user:string;label:string}[]
  switchUser:(user:string)=>void
  restart:(scene:string|null)=>void
}
export type Screen = {
  play:Playground|null
  view:View; identity:string; admin:boolean
  links:{id:number;label:string;icon:string;active:boolean;open:Action}[]
}

