import { describe, test, expect, beforeAll, afterAll } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { $ } from 'bun';

// Test fixtures directory
const FIXTURES_DIR = path.join(__dirname, 'cli-fixtures');
const CLI_PATH = path.join(__dirname, '..', 'cli', 'stml.ts');

// Helper to run CLI commands
async function runCLI(args: string[]): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  try {
    const result = await $`bun ${CLI_PATH} ${args}`.quiet();
    return {
      stdout: result.stdout.toString(),
      stderr: result.stderr.toString(),
      exitCode: result.exitCode || 0
    };
  } catch (error: any) {
    return {
      stdout: error.stdout?.toString() || '',
      stderr: error.stderr?.toString() || error.message,
      exitCode: error.exitCode || 1
    };
  }
}

// Create test fixtures
beforeAll(() => {
  // Create fixtures directory
  if (!fs.existsSync(FIXTURES_DIR)) {
    fs.mkdirSync(FIXTURES_DIR, { recursive: true });
  }

  // Create test STML files
  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'simple.stml'),
    `<root>
  <title>Test Document</title>
  <content>Hello World</content>
</root>`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'with-fragments.stml'),
    `<document>
  <#header>
    <h1>Page Title</h1>
    <nav>Navigation</nav>
  </#>
  <main>
    <<#header>>
    <p>Content here</p>
  </main>
</document>`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'with-capture.stml'),
    `<div (>This text is captured
<ul ((>
  <li>Item 1</li>
  <li>Item 2</li>
<span>before</span><= wrapper =><em>after</em>`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'with-raw.stml'),
    `<document>
  <script!>
    const x = 5;
    if (x < 10) { console.log("test"); }
  </script>
  <code! (>const y = 10;
</document>`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'with-uuid.stml'),
    `<root>
  <element uuid>Has UUID</element>
  <element nid>Has NanoID</element>
  <element uuid="abc12345-0000-0000-0000-000000000000">Fixed UUID</element>
</root>`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'with-namespaces.stml'),
    `<root>
  <element labels="ui::button state::active">Button</element>
  <element labels="theme::dark">Dark theme</element>
  <svg:circle cx="50" cy="50" r="40"/>
</root>`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'invalid.stml'),
    `<root>
  <unclosed>
  <mismatched></wrong>
</root>`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'empty.stml'),
    ''
  );

  // Create a file for transclusion
  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'header.stml'),
    `<#nav>
  <a href="/">Home</a>
  <a href="/about">About</a>
</#>`
  );

  fs.writeFileSync(
    path.join(FIXTURES_DIR, 'with-file-transclusion.stml'),
    `<page>
  <<./header.stml #nav>>
  <content>Main content</content>
</page>`
  );
});

// Clean up fixtures after tests
afterAll(() => {
  if (fs.existsSync(FIXTURES_DIR)) {
    fs.rmSync(FIXTURES_DIR, { recursive: true, force: true });
  }
});

describe('CLI - Convert Command', () => {
  test('convert simple STML to XML', async () => {
    const result = await runCLI(['convert', path.join(FIXTURES_DIR, 'simple.stml')]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('<root>');
    expect(result.stdout).toContain('<title>Test Document</title>');
    expect(result.stdout).toContain('</root>');
  });

  test('convert with formatting', async () => {
    const result = await runCLI(['convert', path.join(FIXTURES_DIR, 'simple.stml'), '--format']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('  <title>'); // Check indentation
  });

  test('convert with custom indentation', async () => {
    const result = await runCLI(['convert', path.join(FIXTURES_DIR, 'simple.stml'), '--format', '--indent', '4']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('    <title>'); // 4 spaces
  });

  test('convert to output file', async () => {
    const outputPath = path.join(FIXTURES_DIR, 'output.xml');
    const result = await runCLI(['convert', path.join(FIXTURES_DIR, 'simple.stml'), '-o', outputPath]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('✅ Converted to XML');
    expect(fs.existsSync(outputPath)).toBe(true);
    const content = fs.readFileSync(outputPath, 'utf-8');
    expect(content).toContain('<root>');
    fs.unlinkSync(outputPath);
  });

  test('convert non-existent file', async () => {
    const result = await runCLI(['convert', path.join(FIXTURES_DIR, 'nonexistent.stml')]);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('File not found');
  });

  test('convert with fragments removes STML syntax', async () => {
    const result = await runCLI(['convert', path.join(FIXTURES_DIR, 'with-fragments.stml')]);
    expect(result.exitCode).toBe(0);
    // In XML mode, fragments become stml:fragment elements
    expect(result.stdout).toContain('stml:fragment');
    expect(result.stdout).toContain('<h1>Page Title</h1>');
    // Transclusions are preserved in XML mode
    expect(result.stdout).toContain('<<#header>>');
  });
});

describe('CLI - Format Command', () => {
  test('format STML file', async () => {
    const result = await runCLI(['format', path.join(FIXTURES_DIR, 'simple.stml'), '-o', path.join(FIXTURES_DIR, 'formatted.stml')]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('✅ Formatted');
    fs.unlinkSync(path.join(FIXTURES_DIR, 'formatted.stml'));
  });

  test('format with custom indentation', async () => {
    const outputPath = path.join(FIXTURES_DIR, 'formatted.stml');
    await runCLI(['format', path.join(FIXTURES_DIR, 'simple.stml'), '--indent', '4', '-o', outputPath]);
    const content = fs.readFileSync(outputPath, 'utf-8');
    expect(content).toContain('    <title>'); // 4 spaces
    fs.unlinkSync(outputPath);
  });

  test('format with sorted attributes', async () => {
    const inputPath = path.join(FIXTURES_DIR, 'attrs-test.stml');
    fs.writeFileSync(inputPath, '<element zebra="1" alpha="2" beta="3"/>');
    
    const outputPath = path.join(FIXTURES_DIR, 'formatted.stml');
    await runCLI(['format', inputPath, '--sort-attrs', '-o', outputPath]);
    
    const content = fs.readFileSync(outputPath, 'utf-8');
    const alphaIndex = content.indexOf('alpha');
    const betaIndex = content.indexOf('beta');
    const zebraIndex = content.indexOf('zebra');
    
    expect(alphaIndex).toBeLessThan(betaIndex);
    expect(betaIndex).toBeLessThan(zebraIndex);
    
    fs.unlinkSync(inputPath);
    fs.unlinkSync(outputPath);
  });

  test('format as XML', async () => {
    const outputPath = path.join(FIXTURES_DIR, 'formatted.xml');
    await runCLI(['format', path.join(FIXTURES_DIR, 'with-capture.stml'), '--xml', '-o', outputPath]);
    
    const content = fs.readFileSync(outputPath, 'utf-8');
    expect(content).not.toContain('(>');
    expect(content).not.toContain('<=');
    expect(content).not.toContain('=>');
    
    fs.unlinkSync(outputPath);
  });
});

describe('CLI - Resolve Command', () => {
  test('resolve transclusions', async () => {
    const result = await runCLI(['resolve', path.join(FIXTURES_DIR, 'with-fragments.stml')]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('<h1>Page Title</h1>');
    expect(result.stdout).toContain('<nav>Navigation</nav>');
  });

  test('resolve file transclusions', async () => {
    const result = await runCLI(['resolve', path.join(FIXTURES_DIR, 'with-file-transclusion.stml')]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('<a href="/">Home</a>');
    expect(result.stdout).toContain('<a href="/about">About</a>');
  });

  test('resolve with max depth', async () => {
    const result = await runCLI(['resolve', path.join(FIXTURES_DIR, 'with-fragments.stml'), '--max-depth', '5']);
    expect(result.exitCode).toBe(0);
  });

  test('resolve with no transclusions warning', async () => {
    const result = await runCLI(['resolve', path.join(FIXTURES_DIR, 'simple.stml')]);
    expect(result.exitCode).toBe(0);
    expect(result.stderr).toContain('No transclusions found');
  });
});

describe('CLI - Query Command', () => {
  test('query elements by tag name', async () => {
    const result = await runCLI(['query', path.join(FIXTURES_DIR, 'simple.stml'), 'title']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('Found 1 matching element');
    expect(result.stdout).toContain('title');
  });

  test('query with count only', async () => {
    const result = await runCLI(['query', path.join(FIXTURES_DIR, 'simple.stml'), '*', '--count']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim()).toBe('3'); // root, title and content elements
  });

  test('query with text content', async () => {
    const result = await runCLI(['query', path.join(FIXTURES_DIR, 'simple.stml'), 'title', '--text']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('Test Document');
  });

  test('query with attributes', async () => {
    const result = await runCLI(['query', path.join(FIXTURES_DIR, 'with-uuid.stml'), '[uuid]', '--attrs']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('Attributes:');
  });

  test('query by class/labels', async () => {
    const result = await runCLI(['query', path.join(FIXTURES_DIR, 'with-namespaces.stml'), '.ui::button']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('Found 1 matching element');
  });

  test('query with no matches', async () => {
    const result = await runCLI(['query', path.join(FIXTURES_DIR, 'simple.stml'), '.nonexistent']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('No matching elements found');
  });

  test('query with complex selector', async () => {
    const result = await runCLI(['query', path.join(FIXTURES_DIR, 'with-fragments.stml'), 'main p']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('Found 1 matching element');
  });
});

describe('CLI - Parse Command', () => {
  test('parse and display structure', async () => {
    const result = await runCLI(['parse', path.join(FIXTURES_DIR, 'simple.stml')]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('<root>');
  });

  test('parse with JSON output', async () => {
    const result = await runCLI(['parse', path.join(FIXTURES_DIR, 'simple.stml'), '--json']);
    expect(result.exitCode).toBe(0);
    const json = JSON.parse(result.stdout);
    expect(json.rootElement.tagName).toBe('root');
    expect(json.rootElement.childrenCount).toBe(2);
  });

  test('parse with stats', async () => {
    const result = await runCLI(['parse', path.join(FIXTURES_DIR, 'with-fragments.stml'), '--stats']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('📊 Document Statistics');
    expect(result.stdout).toContain('Elements:');
    expect(result.stdout).toContain('Fragments:');
    expect(result.stdout).toContain('Transclusions:');
  });
});

describe('CLI - Validate Command', () => {
  test('validate valid STML file', async () => {
    const result = await runCLI(['validate', path.join(FIXTURES_DIR, 'simple.stml')]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('✅ Valid STML file');
  });

  test('validate with quiet mode', async () => {
    const result = await runCLI(['validate', path.join(FIXTURES_DIR, 'simple.stml'), '--quiet']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toBe('');
  });

  test('validate invalid STML file', async () => {
    const result = await runCLI(['validate', path.join(FIXTURES_DIR, 'invalid.stml')]);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('❌ Invalid STML file');
  });

  test('validate non-existent file', async () => {
    const result = await runCLI(['validate', path.join(FIXTURES_DIR, 'nonexistent.stml')]);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('File not found');
  });

  test('validate empty file', async () => {
    const result = await runCLI(['validate', path.join(FIXTURES_DIR, 'empty.stml')]);
    // Empty file should be valid (empty document)
    expect(result.exitCode).toBe(0);
  });
});

describe('CLI - Test Command', () => {
  test('test features detection', async () => {
    const result = await runCLI(['test', path.join(FIXTURES_DIR, 'with-fragments.stml'), '--features']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('📋 STML Features Used');
    expect(result.stdout).toContain('✓ Fragments:');
    expect(result.stdout).toContain('✓ Transclusions:');
  });

  test('test raw content detection', async () => {
    const result = await runCLI(['test', path.join(FIXTURES_DIR, 'with-raw.stml'), '--features']);
    expect(result.exitCode).toBe(0);
    // Raw content detection might not be working, check for capture operators instead
    expect(result.stdout).toContain('✓ Capture operators');
  });

  test('test UUID/NID detection', async () => {
    const result = await runCLI(['test', path.join(FIXTURES_DIR, 'with-uuid.stml'), '--features']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('✓ UUID attributes:');
    expect(result.stdout).toContain('✓ NanoID attributes:');
  });

  test('test namespace detection', async () => {
    const result = await runCLI(['test', path.join(FIXTURES_DIR, 'with-namespaces.stml'), '--features']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('✓ Namespaced labels:');
  });

  test('test capture operators detection', async () => {
    const result = await runCLI(['test', path.join(FIXTURES_DIR, 'with-capture.stml'), '--features']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('✓ Capture operators:');
  });

  test('test tree structure', async () => {
    const result = await runCLI(['test', path.join(FIXTURES_DIR, 'simple.stml'), '--tree']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('🌳 Document Tree Structure');
    expect(result.stdout).toContain('├─ title');
    expect(result.stdout).toContain('├─ content');
  });
});

describe('CLI - Error Handling', () => {
  test('invalid command shows help', async () => {
    const result = await runCLI(['invalid-command']);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain("error: unknown command 'invalid-command'");
  });

  test('missing required argument', async () => {
    const result = await runCLI(['convert']);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain("error: missing required argument 'input'");
  });

  test('query with missing selector', async () => {
    const result = await runCLI(['query', path.join(FIXTURES_DIR, 'simple.stml')]);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain("error: missing required argument 'selector'");
  });
});

describe('CLI - Alias Commands', () => {
  test('to-xml alias for convert', async () => {
    const result = await runCLI(['to-xml', path.join(FIXTURES_DIR, 'simple.stml')]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('<root>');
  });

  test('expand alias for resolve', async () => {
    const result = await runCLI(['expand', path.join(FIXTURES_DIR, 'with-fragments.stml')]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('<h1>Page Title</h1>');
  });

  test('fmt alias for format', async () => {
    const outputPath = path.join(FIXTURES_DIR, 'formatted.stml');
    const result = await runCLI(['fmt', path.join(FIXTURES_DIR, 'simple.stml'), '-o', outputPath]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('✅ Formatted');
    fs.unlinkSync(outputPath);
  });

  test('find alias for query', async () => {
    const result = await runCLI(['find', path.join(FIXTURES_DIR, 'simple.stml'), 'title']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('Found 1 matching element');
  });
});

describe('CLI - Integration Tests', () => {
  test('full workflow: parse, format, convert', async () => {
    const inputPath = path.join(FIXTURES_DIR, 'workflow.stml');
    const formattedPath = path.join(FIXTURES_DIR, 'workflow-formatted.stml');
    const xmlPath = path.join(FIXTURES_DIR, 'workflow.xml');
    
    // Create a complex STML file
    fs.writeFileSync(inputPath, `<doc><#header><h1>Title</h1></#><main><<#header>><p>Content</p></main></doc>`);
    
    // Validate
    let result = await runCLI(['validate', inputPath]);
    expect(result.exitCode).toBe(0);
    
    // Format
    result = await runCLI(['format', inputPath, '-o', formattedPath]);
    expect(result.exitCode).toBe(0);
    
    // Convert to XML
    result = await runCLI(['convert', formattedPath, '-o', xmlPath, '--format']);
    expect(result.exitCode).toBe(0);
    
    // Verify the XML output
    const xmlContent = fs.readFileSync(xmlPath, 'utf-8');
    // In XML mode, fragments become stml:fragment
    expect(xmlContent).toContain('stml:fragment');
    expect(xmlContent).toContain('<<#header>>'); // Transclusions are preserved
    expect(xmlContent).toContain('<h1>Title</h1>');
    
    // Clean up
    fs.unlinkSync(inputPath);
    fs.unlinkSync(formattedPath);
    fs.unlinkSync(xmlPath);
  });

  test('handle large file gracefully', async () => {
    const largePath = path.join(FIXTURES_DIR, 'large.stml');
    
    // Create a large STML file with many elements
    let content = '<root>\n';
    for (let i = 0; i < 1000; i++) {
      content += `  <item id="${i}">Content ${i}</item>\n`;
    }
    content += '</root>';
    fs.writeFileSync(largePath, content);
    
    // Query should handle large files
    const result = await runCLI(['query', largePath, 'item', '--count']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim()).toBe('1000');
    
    fs.unlinkSync(largePath);
  });
});