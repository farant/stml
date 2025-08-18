#!/usr/bin/env bun
import { writeFileSync } from 'fs';

// Create a clean WORKSHOP.stml without forward capture operators
const cleanWorkshop = `<workshop last-touch="${new Date().toISOString()}" last-actor="cleanup">
  <covenant>One wright, one task, one time. Leave evidence visible. Conflicts teach.</covenant>

  <bench name="active-work">
  </bench>

  <lumber-rack name="ready-work">
    <task id="gradient-museum-expansion" status="unclaimed">
      <description>Expand Gradient Museum with recent learnings</description>
      <needs>Review all recent fixes and extract patterns</needs>
      <gradient-potential>high</gradient-potential>
    </task>
    <task id="capture-edge-cases" status="unclaimed">
      <description>Fix remaining 6 skipped tests in gradient-museum.test.ts</description>
      <blocked-by>Need deeper understanding of tokenizer-parser coupling</blocked-by>
      <evidence>Tests documented in gradient museum as learning exhibits</evidence>
    </task>
    <task id="refactor-phase-3" status="unclaimed">
      <description>Continue Option 2 refactoring - extract more features</description>
      <evidence>Already extracted capture, formatter components</evidence>
      <next>Query system, transclusion, fragments</next>
    </task>
  </lumber-rack>

  <compost-bin name="completed-learned">
    <task id="workshop-formatting" wright="claude" status="completed" completed="2025-08-17">
      <description>Fixed workshop.ts formatting issues</description>
      <evidence>Removed forward capture complexity from WORKSHOP.stml</evidence>
      <evidence>Simplified workshop.ts to use standard formatting</evidence>
      <gradient>Forward capture in programmatic AST manipulation is complex</gradient>
    </task>
  </compost-bin>

  <desire-lines name="emerging-patterns">
    <pattern>TypeScript errors often reveal architectural boundaries</pattern>
    <pattern>Smart whitespace vs raw content is recurring theme</pattern>
    <pattern>Agent collaboration yields richer solutions than solo work</pattern>
    <pattern>Filesystem as truth beats in-memory representations</pattern>
  </desire-lines>
</workshop>`;

writeFileSync('./WORKSHOP.stml', cleanWorkshop);
console.log("Created clean WORKSHOP.stml without forward capture operators");
console.log("File size:", cleanWorkshop.length, "chars");