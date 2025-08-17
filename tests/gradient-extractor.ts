#!/usr/bin/env bun
/**
 * Gradient Extractor - Harvest Learning from Failures
 * 
 * Practicum Valoris: gradiens-harvest-automaticus!
 * 
 * This tool:
 * 1. Scans test files for .skip tests
 * 2. Extracts gradients from error_log.md
 * 3. Identifies patterns in failures
 * 4. Generates gradient wealth report
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

interface GradientSource {
  type: 'skipped_test' | 'error_log' | 'comment_gradient';
  location: string;
  description: string;
  constraint?: string;
  lesson?: string;
  fixed?: boolean;
}

class GradientHarvester {
  private gradients: GradientSource[] = [];
  
  /**
   * Scan test files for skipped tests - these are gradient-rich
   */
  scanSkippedTests(dir: string = './tests'): void {
    const files = this.getAllFiles(dir, '.test.ts');
    
    for (const file of files) {
      const content = readFileSync(file, 'utf-8');
      const lines = content.split('\n');
      
      lines.forEach((line, index) => {
        if (line.includes('test.skip') || line.includes('describe.skip')) {
          // Extract test name
          const nameMatch = line.match(/['"](.*?)['"]/);
          const testName = nameMatch ? nameMatch[1] : 'Unknown test';
          
          // Look for gradient comments nearby
          const contextLines = lines.slice(Math.max(0, index - 5), index + 10);
          const gradient = this.extractGradientFromContext(contextLines);
          
          this.gradients.push({
            type: 'skipped_test',
            location: `${file}:${index + 1}`,
            description: testName || 'Unknown test',
            constraint: gradient.constraint,
            lesson: gradient.lesson,
            fixed: false
          });
        }
      });
    }
  }
  
  /**
   * Extract gradients from error log
   */
  scanErrorLog(file: string = './error_log.md'): void {
    try {
      const content = readFileSync(file, 'utf-8');
      const sections = content.split('---\n');
      
      sections.forEach(section => {
        if (section.includes('**Solution**: ✅ Fixed')) {
          // This is a graduated gradient - we learned and fixed
          const errorMatch = section.match(/\*\*Errors?\*\*:?\s*(.*?)(?:\n\n|\*\*)/s);
          const solutionMatch = section.match(/\*\*Solution\*\*:.*?\n(.*?)(?:\n\n|$)/s);
          
          if (errorMatch && solutionMatch) {
            this.gradients.push({
              type: 'error_log',
              location: file,
              description: errorMatch[1]?.split('\n')[0]?.trim() || 'Unknown error',
              lesson: solutionMatch[1]?.trim() || 'No lesson captured',
              fixed: true
            });
          }
        }
      });
    } catch (e) {
      console.log('Error log not found - gradiens-absent');
    }
  }
  
  /**
   * Find gradient-rich comments in code
   */
  scanGradientComments(dir: string = './src'): void {
    const files = this.getAllFiles(dir, '.ts');
    const gradientPatterns = [
      /TODO:/gi,
      /FIXME:/gi,
      /HACK:/gi,
      /WARNING:/gi,
      /NOTE:/gi,
      /constraint[:\s]/gi,
      /assumption[:\s]/gi,
      /gradien[st]/gi
    ];
    
    for (const file of files) {
      const content = readFileSync(file, 'utf-8');
      const lines = content.split('\n');
      
      lines.forEach((line, index) => {
        for (const pattern of gradientPatterns) {
          if (pattern.test(line)) {
            this.gradients.push({
              type: 'comment_gradient',
              location: `${file}:${index + 1}`,
              description: line.trim(),
              fixed: false
            });
            break;
          }
        }
      });
    }
  }
  
  /**
   * Generate gradient wealth report
   */
  generateReport(): string {
    const totalGradients = this.gradients.length;
    const skippedTests = this.gradients.filter(g => g.type === 'skipped_test').length;
    const fixedErrors = this.gradients.filter(g => g.fixed).length;
    const activeConstraints = this.gradients.filter(g => !g.fixed).length;
    
    let report = `# Gradient Wealth Report\n\n`;
    report += `*Practicum Valoris: gradiens-thesaurus-status*\n\n`;
    report += `## Summary\n`;
    report += `- Total Gradients Identified: ${totalGradients}\n`;
    report += `- Active Learning Opportunities: ${activeConstraints}\n`;
    report += `- Graduated Gradients (Fixed): ${fixedErrors}\n`;
    report += `- Skipped Tests (Rich Gradients): ${skippedTests}\n\n`;
    
    report += `## Gradient Density Score: ${this.calculateDensity()}\n\n`;
    
    report += `## Active Gradients (Constraints to Learn From)\n\n`;
    this.gradients
      .filter(g => !g.fixed)
      .forEach(g => {
        report += `### ${g.description}\n`;
        report += `- Location: \`${g.location}\`\n`;
        report += `- Type: ${g.type}\n`;
        if (g.constraint) report += `- Constraint: ${g.constraint}\n`;
        if (g.lesson) report += `- Lesson: ${g.lesson}\n`;
        report += `\n`;
      });
    
    report += `## Graduated Gradients (Lessons Learned)\n\n`;
    this.gradients
      .filter(g => g.fixed)
      .forEach(g => {
        report += `### ✅ ${g.description}\n`;
        report += `- Lesson: ${g.lesson || 'Fixed and documented'}\n`;
        report += `\n`;
      });
    
    report += `## Recommendations\n\n`;
    report += this.generateRecommendations();
    
    return report;
  }
  
  private calculateDensity(): string {
    // Gradient density = gradients per 1000 lines of code
    const totalLines = this.countTotalLines('./src') + this.countTotalLines('./tests');
    const density = (this.gradients.length / totalLines * 1000).toFixed(2);
    return `${density} gradients/KLOC`;
  }
  
  private generateRecommendations(): string {
    let recs = '';
    
    if (this.gradients.filter(g => g.type === 'skipped_test').length > 5) {
      recs += `- **High Skip Count**: ${this.gradients.filter(g => g.type === 'skipped_test').length} skipped tests indicate rich learning opportunities\n`;
      recs += `  - Consider dedicating a session to understanding these constraints\n`;
    }
    
    const todoCount = this.gradients.filter(g => 
      g.type === 'comment_gradient' && g.description.includes('TODO')
    ).length;
    
    if (todoCount > 10) {
      recs += `- **TODO Accumulation**: ${todoCount} TODOs suggest technical debt\n`;
      recs += `  - Each TODO is a gradient waiting to be harvested\n`;
    }
    
    if (this.gradients.filter(g => g.fixed).length > this.gradients.filter(g => !g.fixed).length) {
      recs += `- **Gradient Wealth**: More fixed than active issues - excellent progress!\n`;
      recs += `  - Consider harder problems to maintain gradient flow\n`;
    } else {
      recs += `- **Gradient Opportunity**: More active than fixed issues\n`;
      recs += `  - Rich learning environment - embrace the confusion!\n`;
    }
    
    return recs;
  }
  
  private extractGradientFromContext(lines: string[]): { constraint?: string, lesson?: string } {
    const result: { constraint?: string, lesson?: string } = {};
    
    lines.forEach(line => {
      if (line.includes('Constraint-Identified:') || line.includes('constraint:')) {
        result.constraint = line.split(':').slice(1).join(':').trim();
      }
      if (line.includes('Gradiens-Extractus:') || line.includes('Lesson:')) {
        result.lesson = line.split(':').slice(1).join(':').trim();
      }
    });
    
    return result;
  }
  
  private getAllFiles(dir: string, extension: string): string[] {
    const files: string[] = [];
    
    try {
      const items = readdirSync(dir);
      
      for (const item of items) {
        const fullPath = join(dir, item);
        const stat = statSync(fullPath);
        
        if (stat.isDirectory() && !item.includes('node_modules')) {
          files.push(...this.getAllFiles(fullPath, extension));
        } else if (item.endsWith(extension)) {
          files.push(fullPath);
        }
      }
    } catch (e) {
      // Directory doesn't exist - gradiens-absent
    }
    
    return files;
  }
  
  private countTotalLines(dir: string): number {
    const files = this.getAllFiles(dir, '.ts');
    let total = 0;
    
    for (const file of files) {
      const content = readFileSync(file, 'utf-8');
      total += content.split('\n').length;
    }
    
    return total;
  }
}

// Run the harvester
if (import.meta.main) {
  console.log('🔬 Gradient Harvester - Extracting Learning from Failure...\n');
  
  const harvester = new GradientHarvester();
  
  console.log('Scanning skipped tests...');
  harvester.scanSkippedTests();
  
  console.log('Scanning error log...');
  harvester.scanErrorLog();
  
  console.log('Scanning gradient comments...');
  harvester.scanGradientComments();
  
  const report = harvester.generateReport();
  console.log(report);
  
  // Optionally save report
  if (process.argv.includes('--save')) {
    const { writeFileSync } = await import('fs');
    writeFileSync('./gradient-wealth-report.md', report);
    console.log('\n✅ Report saved to gradient-wealth-report.md');
  }
  
  console.log('\n*Practicum Valoris: gradiens-est-vita!*');
}