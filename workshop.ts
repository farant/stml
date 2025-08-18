#!/usr/bin/env bun
/**
 * Workshop STML - Filesystem-based todo system using STML format
 * One wright, one task, one time. Leave evidence visible.
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { parseStml, S, formatStml } from './src';
import { NodeType } from './src/types';
import type { ElementNode } from './src/types';

// Workshop file can be overridden with WORKSHOP_FILE env var, not command line arg
const WORKSHOP_FILE = process.env.WORKSHOP_FILE || join(process.cwd(), 'WORKSHOP.stml');

interface WorkshopAction {
  action: 'claim' | 'evidence' | 'complete' | 'block' | 'list' | 'add';
  taskId?: string;
  agent?: string;
  note?: string;
  description?: string;
}

function readWorkshop(): string {
  try {
    return readFileSync(WORKSHOP_FILE, 'utf-8');
  } catch (e) {
    // Only show message if file truly doesn't exist
    if ((e as any).code === 'ENOENT') {
      // Don't show message - just create silently
      // console.error('WORKSHOP.stml not found. Creating...');
    }
    const template = `<workshop last-touch="${new Date().toISOString()}" last-actor="system">
  <covenant>
    One wright, one task, one time. Leave evidence visible. Conflicts teach.
  </covenant>

  <bench name="active-work">
  </bench>

  <lumber-rack name="ready-work">
  </lumber-rack>

  <compost-bin name="completed-learned">
  </compost-bin>

  <desire-lines name="emerging-patterns">
  </desire-lines>
</workshop>`;
    writeFileSync(WORKSHOP_FILE, template);
    return template;
  }
}

function writeWorkshop(content: string, action: string, agent: string = 'unknown'): void {
  // Debug: check if content is actually different
  try {
    const existing = readFileSync(WORKSHOP_FILE, 'utf-8');
    if (existing === content) {
      console.error('WARNING: Content unchanged after', action);
    }
  } catch (e) {
    // File might not exist yet
  }
  
  // Debug: check what we're writing
  if (action.includes('added task')) {
    const taskId = action.replace('added task ', '');
    if (!content.includes(taskId)) {
      console.error(`ERROR: About to write file without task ${taskId}!`);
      return; // Don't write
    }
  }
  
  writeFileSync(WORKSHOP_FILE, content);
  console.log(`✓ Workshop touched: ${action} by ${agent}`);
}

function updateWorkshopMetadata(doc: any, agent: string): void {
  const workshop = doc.rootElement;
  if (workshop) {
    workshop.attributes.set('last-touch', new Date().toISOString());
    workshop.attributes.set('last-actor', agent);
  }
}

function findTaskById(doc: any, taskId: string): ElementNode | null {
  const $ = S(doc);
  const tasks = $.find(`task[id="${taskId}"]`);
  return tasks.length > 0 ? tasks.get(0) as ElementNode : null;
}

function addEvidence(doc: any, taskId: string, evidence: string, agent: string): boolean {
  const task = findTaskById(doc, taskId);
  if (!task) {
    console.error(`Task '${taskId}' not found`);
    return false;
  }

  // Create new evidence element
  const evidenceNode: ElementNode = {
    type: NodeType.Element,
    tagName: 'evidence',
    attributes: new Map([['date', new Date().toISOString().split('T')[0]]]) as Map<string, string>,
    children: [{
      type: NodeType.Text,
      content: evidence
    }]
  };

  // Add evidence after description but before any next/blocked-by elements
  let insertIndex = 0;
  for (let i = 0; i < task.children.length; i++) {
    const child = task.children[i];
    if (child && child.type === NodeType.Element && (child as ElementNode).tagName === 'description') {
      insertIndex = i + 1;
    }
    if (child && child.type === NodeType.Element && ['next', 'blocked-by', 'blocks', 'enables', 'needs'].includes((child as ElementNode).tagName)) {
      break;
    }
    if (child && child.type === NodeType.Element && (child as ElementNode).tagName === 'evidence') {
      insertIndex = i + 1;
    }
  }

  task.children.splice(insertIndex, 0, evidenceNode);
  evidenceNode.parent = task;
  return true;
}

function claimTask(doc: any, taskId: string, agent: string): boolean {
  const task = findTaskById(doc, taskId);
  if (!task) {
    console.error(`Task '${taskId}' not found`);
    return false;
  }

  // Update task attributes
  task.attributes.set('wright', agent);
  task.attributes.set('status', 'active');
  task.attributes.set('started', new Date().toISOString());
  
  return true;
}

function completeTask(doc: any, taskId: string, agent: string): boolean {
  const task = findTaskById(doc, taskId);
  if (!task) {
    console.error(`Task '${taskId}' not found`);
    return false;
  }

  // Update task attributes
  task.attributes.set('status', 'completed');
  task.attributes.set('completed', new Date().toISOString().split('T')[0] || '');
  if (!task.attributes.has('wright')) {
    task.attributes.set('wright', agent);
  }

  // Move task to compost-bin
  const $ = S(doc);
  const compostBin = $.find('compost-bin');
  if (compostBin.length > 0 && task.parent) {
    // Remove from current parent
    const parent = task.parent as ElementNode;
    const index = parent.children.indexOf(task);
    if (index >= 0) {
      parent.children.splice(index, 1);
    }
    
    // Add to compost-bin (at the beginning for recency)
    const compostNode = compostBin.get(0) as ElementNode;
    compostNode.children.unshift(task);
    task.parent = compostNode;
  }

  return true;
}

function addTask(doc: any, taskId: string, description: string): boolean {
  const $ = S(doc);
  const lumberRack = $.find('lumber-rack');
  if (lumberRack.length === 0) {
    console.error('lumber-rack section not found');
    return false;
  }

  // Create new task element - use normal structure and let formatter auto-convert
  const taskNode: ElementNode = {
    type: NodeType.Element,
    tagName: 'task',
    attributes: new Map([
      ['id', taskId],
      ['status', 'unclaimed']
    ]),
    children: [
      {
        type: NodeType.Element,
        tagName: 'description',
        attributes: new Map(),
        children: [{
          type: NodeType.Text,
          content: description
        }]
      }
    ]
  };

  // Set parent references correctly
  if (taskNode.children[0]) {
    taskNode.children[0].parent = taskNode;
    const descNode = taskNode.children[0] as ElementNode;
    if (descNode.children?.[0]) {
      descNode.children[0].parent = descNode;
    }
  }

  const lumberNode = lumberRack.get(0) as ElementNode;
  
  // Simply add the task without extra whitespace nodes
  // The formatter will handle proper indentation
  lumberNode.children.push(taskNode);
  taskNode.parent = lumberNode;

  return true;
}

function listTasks(doc: any): void {
  const $ = S(doc);
  
  console.log('\n📋 WORKSHOP Status:\n');
  console.log(`Last touch: ${doc.rootElement?.attributes.get('last-touch')}`);
  console.log(`Last actor: ${doc.rootElement?.attributes.get('last-actor')}\n`);

  // Active tasks
  console.log('BENCH (Active Work)');
  console.log('─'.repeat(40));
  const activeTasks = $.find('bench task');
  activeTasks.each((taskNode) => {
    const task = S(taskNode);
    const id = task.attr('id');
    const wright = task.attr('wright') || 'unassigned';
    const status = task.attr('status') || 'unknown';
    const desc = task.find('description').text();
    console.log(`  • [${id}] ${wright} - ${status}`);
    console.log(`    ${desc}`);
    
    // Show recent evidence
    const evidence = task.find('evidence');
    evidence.each((e) => {
      const ev = S(e);
      console.log(`    → ${ev.text()}`);
    });
  });

  // Ready tasks
  console.log('\nLUMBER-RACK (Ready Work)');
  console.log('─'.repeat(40));
  const readyTasks = $.find('lumber-rack task');
  readyTasks.each((taskNode) => {
    const task = S(taskNode);
    const id = task.attr('id');
    const status = task.attr('status') || 'unclaimed';
    const desc = task.find('description').text();
    console.log(`  • [${id}] ${status}`);
    console.log(`    ${desc}`);
    
    const blockedBy = task.find('blocked-by').text();
    if (blockedBy) {
      console.log(`    ⚠ Blocked by: ${blockedBy}`);
    }
  });

  // Count completed
  const completed = $.find('compost-bin task');
  console.log(`\nCOMPOST-BIN: ${completed.length} completed tasks`);

  // Show patterns
  console.log('\nDESIRE-LINES (Patterns)');
  console.log('─'.repeat(40));
  const patterns = $.find('pattern');
  patterns.each((p) => {
    console.log(`  • ${S(p).text()}`);
  });
  
  console.log('');
}

// CLI Interface
const args = process.argv.slice(2);
const command = args[0];
const taskId = args[1];
const extra = args.slice(2).join(' ');

const agent = process.env.USER || 'unknown';

// Read and parse workshop
const content = readWorkshop();
const doc = parseStml(content);

let success = false;

switch (command) {
  case 'claim':
    if (!taskId) {
      console.error('Usage: workshop claim <task-id>');
      process.exit(1);
    }
    success = claimTask(doc, taskId, agent);
    if (success) {
      updateWorkshopMetadata(doc, agent);
      // Format without auto-forward-capture to keep workshop files simple
      const newContent = doc.rootElement ? formatStml(doc.rootElement, { 
        mode: 'xml'  // Use XML mode to disable auto-forward-capture
      }) : '';
      writeWorkshop(newContent, `claimed ${taskId}`, agent);
    }
    break;
    
  case 'evidence':
  case 'spane':
  case 'note':
    if (!taskId || !extra) {
      console.error('Usage: workshop evidence <task-id> <note>');
      process.exit(1);
    }
    success = addEvidence(doc, taskId, extra, agent);
    if (success) {
      updateWorkshopMetadata(doc, agent);
      // Format without auto-forward-capture to keep workshop files simple
      const newContent = doc.rootElement ? formatStml(doc.rootElement, { 
        mode: 'xml'  // Use XML mode to disable auto-forward-capture
      }) : '';
      writeWorkshop(newContent, `added evidence to ${taskId}`, agent);
    }
    break;
    
  case 'complete':
  case 'done':
    if (!taskId) {
      console.error('Usage: workshop complete <task-id>');
      process.exit(1);
    }
    success = completeTask(doc, taskId, agent);
    if (success) {
      updateWorkshopMetadata(doc, agent);
      // Format without auto-forward-capture to keep workshop files simple
      const newContent = doc.rootElement ? formatStml(doc.rootElement, { 
        mode: 'xml'  // Use XML mode to disable auto-forward-capture
      }) : '';
      writeWorkshop(newContent, `completed ${taskId}`, agent);
    }
    break;
    
  case 'add':
  case 'new':
    if (!taskId || !extra) {
      console.error('Usage: workshop add <task-id> <description>');
      process.exit(1);
    }
    success = addTask(doc, taskId, extra);
    if (success) {
      updateWorkshopMetadata(doc, agent);
      // Format without auto-forward-capture to keep workshop files simple
      const newContent = doc.rootElement ? formatStml(doc.rootElement, { 
        mode: 'xml'  // Use XML mode to disable auto-forward-capture
      }) : '';
      
      // Debug: check if task appears
      if (!newContent.includes(taskId)) {
        console.error(`ERROR: Task ${taskId} not in formatted output!`);
        console.error('Output length:', newContent.length);
      }
      
      writeWorkshop(newContent, `added task ${taskId}`, agent);
    }
    break;
    
  case 'list':
  case 'ls':
  case undefined:
    listTasks(doc);
    break;
    
  default:
    console.log(`
Workshop - STML-based todo system

Commands:
  workshop list                List all tasks
  workshop claim <id>          Claim a task
  workshop evidence <id> <note> Add work evidence
  workshop complete <id>        Mark task complete
  workshop add <id> <desc>      Add new task to lumber-rack
  
Examples:
  bun workshop.ts claim refactor-parser
  bun workshop.ts evidence refactor-parser "Split into modules"
  bun workshop.ts complete refactor-parser
  bun workshop.ts add new-feature "Implement caching"
    `);
}