type StreetLightsProps = {
  timeOfDay: number
}

const LIGHT_POSITIONS: Array<[number, number]> = [
  [-420, -320], [-150, -320], [120, -320], [390, -320],
  [-420, -20], [-150, -20], [120, -20], [390, -20],
  [-420, 260], [-150, 260], [120, 260],
  [-280, -170], [-280, 110],
  [220, -170], [220, 110],
]

export function StreetLights({ timeOfDay }: StreetLightsProps) {
  const isNight = timeOfDay < 6.5 || timeOfDay > 19.5

  return (
    <group name="streetlights">
      {LIGHT_POSITIONS.map(([x, z], index) => (
        <group key={`streetlight-${index}`}>
          <mesh position={[x, 30, z]} castShadow receiveShadow>
            <cylinderGeometry args={[1.5, 2, 60, 5]} />
            <meshStandardMaterial color="#8a8a8a" roughness={0.6} metalness={0} />
          </mesh>

          <mesh position={[x, 61, z]} castShadow receiveShadow>
            <boxGeometry args={[8, 4, 8]} />
            <meshStandardMaterial
              color={isNight ? '#fffde7' : '#aaaaaa'}
              emissive={isNight ? '#fffde7' : '#000000'}
              emissiveIntensity={isNight ? 1 : 0}
              roughness={0.5}
              metalness={0}
            />
          </mesh>
        </group>
      ))}

      {isNight &&
        LIGHT_POSITIONS.slice(0, 14).map(([x, z], index) => (
          <pointLight
            key={`streetlight-glow-${index}`}
            position={[x, 58, z]}
            intensity={2.5}
            distance={280}
            color="#fffde7"
            decay={2}
          />
        ))}
    </group>
  )
}
