#!/bin/bash

# STML CLI Demo Script
# This demonstrates the various CLI commands

echo "==================================="
echo "       STML CLI Demo"
echo "==================================="
echo

# Show version
echo "📦 Version:"
./bin/stml --version
echo

# Validate a file
echo "✅ Validating STML file:"
./bin/stml validate test-files/header.stml
echo

# Parse and show stats
echo "📊 Document statistics:"
./bin/stml parse test-files/complex.stml --stats
echo

# Convert to XML
echo "🔄 Converting to XML (first 20 lines):"
./bin/stml convert test-files/header.stml --format | head -20
echo

# Resolve transclusions
echo "🔗 Resolving transclusions:"
./bin/stml resolve test-files/main.stml -o /tmp/resolved.stml --format
echo "   First 15 lines of resolved file:"
head -15 /tmp/resolved.stml
echo

# Format a file
echo "🎨 Formatting STML:"
echo "<test><unformatted>content</unformatted></test>" > /tmp/test.stml
./bin/stml format /tmp/test.stml --indent 4
echo "   Formatted content:"
cat /tmp/test.stml
echo

echo
echo "==================================="
echo "    Demo Complete!"
echo "====================================="
echo
echo "Run './bin/stml --help' for more options"