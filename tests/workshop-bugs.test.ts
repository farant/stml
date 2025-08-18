import { test, expect } from 'bun:test';
import { parseStml, formatStml } from '../src';
import { NodeType } from '../src/types';
import type { ElementNode } from '../src/types';

test('workshop bug: adding task to lumber-rack with existing forward capture tasks', () => {
  // This is the actual structure from WORKSHOP.stml that was causing issues
  const stml = `<lumber-rack name="ready-work">
    <task id="existing-1" status="unclaimed">
      <description (>Existing task with forward capture
    </task>
  </lumber-rack>`;
  
  // Parse with forward capture preservation (as workshop.ts was doing)
  const doc = parseStml(stml);
  
  // The root element IS lumber-rack in this test
  const lumberRack = doc.rootElement as ElementNode;
  
  expect(lumberRack).toBeDefined();
  expect(lumberRack.tagName).toBe('lumber-rack');
  
  // Add a new task programmatically
  const newTask: ElementNode = {
    type: NodeType.Element,
    tagName: 'task',
    attributes: new Map([['id', 'new-task'], ['status', 'unclaimed']]),
    children: [{
      type: NodeType.Element,
      tagName: 'description',
      attributes: new Map(),
      children: [{
        type: NodeType.Text,
        content: 'New task description'
      }]
    }]
  };
  
  // Set parent references
  if (newTask.children[0]) {
    newTask.children[0].parent = newTask;
    const firstChild = newTask.children[0] as ElementNode;
    if (firstChild.children[0]) {
      firstChild.children[0].parent = newTask.children[0];
    }
  }
  
  lumberRack.children.push(newTask);
  newTask.parent = lumberRack;
  
  // Format back with preservation
  const formatted = formatStml(doc.rootElement!);
  
  // The bug: new task doesn't appear in formatted output
  expect(formatted).toContain('new-task');
  expect(formatted).toContain('New task description');
});

test('workshop bug: forward capture formatting creates extra whitespace', () => {
  const stml = `<task id="test">
    <description (>Simple description
    <evidence (>Some evidence
  </task>`;
  
  const doc = parseStml(stml);
  const formatted = formatStml(doc.rootElement!);
  
  // The bug: formatted output has extra newlines between elements
  const lines = formatted.split('\n');
  
  // Should not have blank lines between description and evidence
  const descIndex = lines.findIndex(l => l.includes('description'));
  const evidIndex = lines.findIndex(l => l.includes('evidence'));
  
  // There should be at most 1 line between them (the closing of description)
  expect(evidIndex - descIndex).toBeLessThanOrEqual(2);
});

test('workshop bug: mixing forward capture and normal elements breaks formatting', () => {
  const stml = `<lumber-rack>
    <task id="forward-capture-task">
      <description (>Forward capture description
    </task>
  </lumber-rack>`;
  
  const doc = parseStml(stml);
  const lumberRack = doc.rootElement as ElementNode;
  
  // Add a normal task (without forward capture)
  const normalTask: ElementNode = {
    type: NodeType.Element,
    tagName: 'task',
    attributes: new Map([['id', 'normal-task']]),
    children: [{
      type: NodeType.Element,
      tagName: 'description',
      attributes: new Map(),
      children: [{
        type: NodeType.Text,
        content: 'Normal description'
      }]
    }]
  };
  
  if (normalTask.children[0]) {
    normalTask.children[0].parent = normalTask;
    const firstChild = normalTask.children[0] as ElementNode;
    if (firstChild.children[0]) {
      firstChild.children[0].parent = normalTask.children[0];
    }
  }
  
  lumberRack.children.push(normalTask);
  normalTask.parent = lumberRack;
  
  const formatted = formatStml(doc.rootElement!);
  
  // Both tasks should appear correctly
  expect(formatted).toContain('forward-capture-task');
  expect(formatted).toContain('Forward capture description');
  expect(formatted).toContain('normal-task');
  expect(formatted).toContain('Normal description');
  
  // And the forward capture operator should be preserved
  expect(formatted).toContain('(>');
});