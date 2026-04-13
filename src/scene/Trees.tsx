import { useMemo } from 'react'

const TREE_POSITIONS: Array<[number, number]> = [
  [-350, -320], [-280, -320], [-180, -320], [-80, -320], [20, -320], [120, -320], [220, -320], [320, -320],
  [-350, 260], [-280, 260], [-180, 260], [-80, 260], [20, 260], [120, 260], [220, 260],
  [-420, -220], [-420, -120], [-420, -20], [-420, 80], [-420, 160],
  [480, -220], [480, -120], [480, -20], [480, 80], [480, 160],
  [-380, -260], [-160, -260], [60, -260], [280, -260],
  [-380, 20], [-160, 20], [60, 20], [280, 20],
  [-380, 200], [-160, 200], [60, 200],
  [-550, -350], [-550, 0], [-550, 300],
  [550, -350], [550, 0], [550, 300],
  [-200, -450], [100, -450], [400, -450],
  [-200, 350], [100, 350], [400, 350],
]

type TreeSpec = {
  key: string
  x: number
  z: number
  height: number
  radius: number
}

function mod(value: number, base: number): number {
  return ((value % base) + base) % base
}

export function Trees() {
  const trees = useMemo<TreeSpec[]>(() => {
    return TREE_POSITIONS.map(([x, z], index) => {
      const height = 30 + mod(x * 7 + z * 13, 20)
      const radius = 14 + mod(x * 3 + z * 7, 8)

      return {
        key: `tree-${index}`,
        x,
        z,
        height,
        radius,
      }
    })
  }, [])

  return (
    <group name="trees">
      {trees.map((tree) => (
        <group key={tree.key}>
          <mesh position={[tree.x, 9, tree.z]} castShadow receiveShadow>
            <cylinderGeometry args={[2.5, 3.5, 12, 6]} />
            <meshStandardMaterial color="#5c3d1e" roughness={0.9} metalness={0} />
          </mesh>

          <mesh position={[tree.x, 12 + tree.height / 2, tree.z]} castShadow receiveShadow>
            <coneGeometry args={[tree.radius, tree.height, 6]} />
            <meshStandardMaterial color="#2d6a2d" roughness={0.8} metalness={0} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
