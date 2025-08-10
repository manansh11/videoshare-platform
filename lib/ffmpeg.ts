import { spawn } from 'child_process'
import { promisify } from 'util'
import { exec } from 'child_process'
import path from 'path'
import fs from 'fs/promises'

const execAsync = promisify(exec)

export async function getVideoDuration(inputPath: string): Promise<number> {
  const command = `ffprobe -v quiet -show_entries format=duration -of csv=p=0 "${inputPath}"`
  const { stdout } = await execAsync(command)
  return parseFloat(stdout.trim())
}

export async function generatePoster(inputPath: string, outputPath: string, duration: number): Promise<void> {
  const seekTime = duration * 0.25 // 25% through the video
  const command = [
    'ffmpeg',
    '-i', inputPath,
    '-ss', seekTime.toString(),
    '-vframes', '1',
    '-q:v', '2',
    '-y',
    outputPath
  ]

  return new Promise((resolve, reject) => {
    const process = spawn('ffmpeg', command.slice(1))
    
    process.on('close', (code) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`ffmpeg poster generation failed with code ${code}`))
      }
    })

    process.on('error', reject)
  })
}

export async function transcodeToHLS(inputPath: string, outputDir: string): Promise<void> {
  await fs.mkdir(outputDir, { recursive: true })

  const masterPlaylist = path.join(outputDir, 'master.m3u8')
  
  const command = [
    'ffmpeg',
    '-i', inputPath,
    '-c:v', 'libx264',
    '-c:a', 'aac',
    '-preset', 'fast',
    '-g', '48', // Keyframe every 2 seconds at 24fps
    '-keyint_min', '48',
    '-sc_threshold', '0',
    '-b_strategy', '0',
    '-use_editlist', '0',
    '-f', 'hls',
    '-hls_time', '4',
    '-hls_list_size', '0',
    '-hls_segment_filename', path.join(outputDir, '%v_%03d.ts'),
    
    // Multiple bitrates
    '-map', '0:v:0', '-map', '0:a:0',
    '-map', '0:v:0', '-map', '0:a:0', 
    '-map', '0:v:0', '-map', '0:a:0',
    
    // 1080p
    '-s:v:0', '1920x1080', '-b:v:0', '6000k', '-maxrate:v:0', '6500k', '-bufsize:v:0', '12000k',
    // 720p
    '-s:v:1', '1280x720', '-b:v:1', '3000k', '-maxrate:v:1', '3200k', '-bufsize:v:1', '6000k',
    // 480p
    '-s:v:2', '854x480', '-b:v:2', '1200k', '-maxrate:v:2', '1300k', '-bufsize:v:2', '2400k',
    
    // Audio bitrates
    '-b:a:0', '128k',
    '-b:a:1', '128k', 
    '-b:a:2', '96k',
    
    '-var_stream_map', 'v:0,a:0 v:1,a:1 v:2,a:2',
    '-master_pl_name', 'master.m3u8',
    '-y',
    path.join(outputDir, '%v.m3u8')
  ]

  return new Promise((resolve, reject) => {
    const process = spawn('ffmpeg', command.slice(1))
    
    let stderr = ''
    process.stderr?.on('data', (data) => {
      stderr += data.toString()
    })
    
    process.on('close', (code) => {
      if (code === 0) {
        resolve()
      } else {
        console.error('FFmpeg stderr:', stderr)
        reject(new Error(`ffmpeg HLS transcoding failed with code ${code}`))
      }
    })

    process.on('error', reject)
  })
}