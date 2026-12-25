import type { Pose, Step } from '@doce/vision'
import { Image, StyleSheet, View } from 'react-native'
import Svg, { Circle, Line } from 'react-native-svg'
import type { Picture } from '../engine/types'
import { COLOR } from '../theme'

/** Pairs of joints that make a stick body, in the order the pose model gives them. */
const BONES = [[5, 6], [5, 7], [7, 9], [6, 8], [8, 10], [5, 11], [6, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16]] as const
const SURE = 0.35

/** A frame of the video with both bodies drawn over it, and the ball when it can be seen. */
export function FrameView({ picture, step, read, touch, label }: { picture: Picture; step?: Step | null; read?: { width: number; height: number }; touch?: { x: number; y: number } | null; label: string }) {
  const size = read ?? picture
  return (
    <View style={[styles.frame, { aspectRatio: picture.width / picture.height }]}>
      <Image source={{ uri: picture.uri }} accessibilityLabel={label} style={styles.fill} resizeMode="contain" />
      {step && (
        <Svg aria-hidden style={styles.fill} viewBox={`0 0 ${size.width} ${size.height}`}>
          {step.a && <Body pose={step.a} colour="#FFFFFF" wide={size.width / 210} />}
          {step.b && <Body pose={step.b} colour="#FFD23F" wide={size.width / 210} />}
          {step.ball && <Circle cx={(step.ball.x1 + step.ball.x2) / 2} cy={(step.ball.y1 + step.ball.y2) / 2} r={(step.ball.x2 - step.ball.x1) * 0.8} stroke="#FFFFFF" strokeWidth={size.width / 320} fill="none" />}
          {touch && <Circle cx={touch.x} cy={touch.y} r={size.width / 45} stroke="#FF3B4E" strokeWidth={size.width / 200} fill="none" />}
        </Svg>
      )}
    </View>
  )
}

function Body({ pose, colour, wide }: { pose: Pose; colour: string; wide: number }) {
  return (
    <>
      {[COLOR.ink, colour].map((c, layer) =>
        BONES.map(([i, j]) => {
          const p = pose.points[i]!
          const q = pose.points[j]!
          if (p.c < SURE || q.c < SURE) return null
          return <Line key={`${layer}-${i}-${j}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={c} strokeWidth={layer === 0 ? wide * 1.9 : wide} strokeLinecap="round" />
        }),
      )}
    </>
  )
}

const styles = StyleSheet.create({
  frame: { width: '100%', backgroundColor: '#000' },
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
})
