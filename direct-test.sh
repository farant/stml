#!/bin/bash
echo "Direct test - adding task"
/Users/francisarant/.bun/bin/bun workshop.ts add direct-shell-test "Added directly from shell"
echo "Checking if task exists:"
grep direct-shell-test WORKSHOP.stml