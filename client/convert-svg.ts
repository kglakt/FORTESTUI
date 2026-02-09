// Script to convert SVG to PNG using sharp
// Run: npx ts-node convert-svg.ts

import sharp from 'sharp';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

const INPUT_DIR = './public/baucua';
const OUTPUT_DIR = './public/baucua';

async function convertSvgToPng() {
    const files = readdirSync(INPUT_DIR).filter(f => f.endsWith('.svg'));

    for (const file of files) {
        const inputPath = join(INPUT_DIR, file);
        const outputPath = join(OUTPUT_DIR, file.replace('.svg', '.png'));

        const svgBuffer = readFileSync(inputPath);

        await sharp(svgBuffer)
            .resize(1024, 768)
            .png()
            .toFile(outputPath);

        console.log(`✅ Converted: ${file} → ${file.replace('.svg', '.png')}`);
    }

    console.log('\n🎉 All SVG files converted to PNG!');
}

convertSvgToPng().catch(console.error);
