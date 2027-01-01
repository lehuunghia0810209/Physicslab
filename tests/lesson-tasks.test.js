import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPLETE_LESSONS} from '../src/data/learning/lesson-content.js';
import {LESSON_TASKS} from '../src/data/learning/lesson-tasks.js';
import {SimulationRegistry} from '../src/data/registry.js';
import {LAB_EXPERIMENTS} from '../src/core/lab-experiments.js';
import {PRESETS} from '../src/field/presets.js';
import {existsSync} from 'node:fs';

test('every lesson-to-experiment link exists and tells the student what to do and what to look for',()=>{
 const lessons=new Set(COMPLETE_LESSONS.map(x=>x.id)),labs=new Set(LAB_EXPERIMENTS.map(x=>x.id));
 for(const [id,tasks] of Object.entries(LESSON_TASKS)){
  assert.ok(lessons.has(id),id);
  for(const task of tasks){
   assert.ok({lab:()=>labs.has(task.id),field:()=>PRESETS[task.id],simulation:()=>SimulationRegistry.get(task.id)}[task.type](),`${id} → ${task.type}/${task.id}`);
   if(task.type==='field')for(const end of ['','-dark'])assert.ok(existsSync(new URL(`../public/field-cards/${task.id}${end}.webp`,import.meta.url)),`thiếu ảnh ${task.id}${end}`);
   assert.ok(task.task.length>=20&&task.look.length>=15,`${id}: ${task.id}`);
  }
 }
});
test('the two experiments of the Final Edition are reachable from lessons',()=>{
 const all=Object.values(LESSON_TASKS).flat();
 for(const id of ['simple-pendulum','archimedes'])assert.ok(all.some(task=>task.id===id),id);
});
