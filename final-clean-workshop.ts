#!/usr/bin/env bun
import { writeFileSync } from 'fs';

// Create final clean WORKSHOP.stml - no forward capture, standard XML structure
const cleanWorkshop = `<workshop last-touch="${new Date().toISOString()}" last-actor="final-cleanup">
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
      <evidence>Disabled auto-forward-capture in workshop.ts using XML mode</evidence>
      <evidence>Adopted agent advice: simple > clever for tools</evidence>
      <gradient>Forward capture in programmatic AST manipulation is complex</gradient>
      <gradient>Tools should have eigen-simplicité - right simplicity for purpose</gradient>
    </task>
  </compost-bin>

  <desire-lines name="emerging-patterns">
    <pattern>TypeScript errors often reveal architectural boundaries</pattern>
    <pattern>Smart whitespace vs raw content is recurring theme</pattern>
    <pattern>Agent collaboration yields richer solutions than solo work</pattern>
    <pattern>Filesystem as truth beats in-memory representations</pattern>
    <pattern>Workshop files want robuste-boring not clever-fragile</pattern>
  </desire-lines>
</workshop>`;

writeFileSync('./WORKSHOP.stml', cleanWorkshop);
console.log("Created final clean WORKSHOP.stml");
console.log("- No forward capture operators");
console.log("- Standard XML structure");
console.log("- Compatible with workshop.ts");