/// <reference types="@react-three/fiber" />
"use client"

import React, { Suspense, useEffect, useMemo } from "react"
import { Canvas, useThree } from "@react-three/fiber"
import { OrbitControls, Environment, ContactShadows, Html, useProgress } from "@react-three/drei"
import { useGLTF } from "@react-three/drei"
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"
import * as THREE from "three"

type ViewerProps = {
  src: string
  className?: string
}

type ViewerErrorBoundaryProps = {
  children: React.ReactNode
  src: string
}

type ViewerErrorBoundaryState = {
  hasError: boolean
}

class ViewerErrorBoundary extends React.Component<
  ViewerErrorBoundaryProps,
  ViewerErrorBoundaryState
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidUpdate(previousProps: ViewerErrorBoundaryProps) {
    if (previousProps.src !== this.props.src && this.state.hasError) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[240px] w-full items-center justify-center bg-ui-bg-subtle text-ui-fg-muted">
          <span className="txt-small">3D preview unavailable</span>
        </div>
      )
    }

    return this.props.children
  }
}

function Loader() {
  const { progress } = useProgress()
  return (
    <Html center>
      <div className="flex flex-col items-center justify-center text-center">
        <div className="w-12 h-12 rounded-full border-4 border-ui-bg-subtle animate-spin mb-2" />
        <div className="txt-small txt-ui-fg-subtle">Loading {Math.round(progress)}%</div>
      </div>
    </Html>
  )
}

const Model = React.forwardRef(({ src }: { src: string }, ref: any) => {
  const gltf = useGLTF(src, true)
  const model = useMemo(() => clone(gltf.scene), [gltf.scene])

  useEffect(() => {
    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)
    const scale = maxDim > 0 ? 1 / maxDim : 1
    const center = box.getCenter(new THREE.Vector3())
    const normalizedScale = scale * 1.25

    model.scale.setScalar(normalizedScale)
    model.position.set(
      -center.x * normalizedScale,
      -center.y * normalizedScale,
      -center.z * normalizedScale
    )
  }, [model])

  return <primitive ref={ref} object={model} />
})
Model.displayName = "Model"

function Scene({ src }: { src: string }) {
  const { camera, scene, size } = useThree()
  const modelRef = React.useRef<any>(null)
  const controlsRef = React.useRef<any>(null)

  useEffect(() => {
    camera.position.set(0, 0.15, 2.2)
    camera.updateProjectionMatrix()
  }, [camera])

  useEffect(() => {
    // add programmatic lights
    const amb = new THREE.AmbientLight(0xffffff, 0.9)
    const dir1 = new THREE.DirectionalLight(0xffffff, 0.6)
    dir1.position.set(5, 5, 5)
    const dir2 = new THREE.DirectionalLight(0xffffff, 0.2)
    dir2.position.set(-5, 2, -5)

    scene.add(amb, dir1, dir2)
    return () => {
      scene.remove(amb)
      scene.remove(dir1)
      scene.remove(dir2)
    }
  }, [scene])

  useEffect(() => {
    if (!modelRef.current) return
    const box = new THREE.Box3().setFromObject(modelRef.current)
    const sizeVec = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const maxDim = Math.max(sizeVec.x, sizeVec.y, sizeVec.z)
    if (maxDim <= 0) return

    const fov =
      ((camera as THREE.PerspectiveCamera).fov || 35) * (Math.PI / 180)
    const aspect = size.width / Math.max(size.height, 1)
    const fitHeightDistance = maxDim / (2 * Math.tan(fov / 2))
    const fitWidthDistance = fitHeightDistance / Math.max(aspect, 0.1)
    const z = Math.max(fitHeightDistance, fitWidthDistance) * 1.05

    camera.position.set(center.x, center.y + maxDim * 0.08, center.z + z)
    camera.lookAt(center)
    camera.updateProjectionMatrix()

    if (controlsRef.current) {
      controlsRef.current.target.copy(center)
      controlsRef.current.minDistance = z * 0.45
      controlsRef.current.maxDistance = z * 2.5
      controlsRef.current.update()
    }
  }, [camera, size])

  return (
    <>
      <Suspense fallback={<Loader />}>
        <Model ref={modelRef} src={src} />
        <Environment preset="studio" />
      </Suspense>
      <ContactShadows position={[0, -1.4, 0]} opacity={0.5} blur={2} far={2} />
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={true}
        enableRotate={true}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.6}
        zoomSpeed={0.9}
        minDistance={0.8}
        maxDistance={6}
        autoRotate={false}
        autoRotateSpeed={0.35}
      />
    </>
  )
}

const Product3DViewer: React.FC<ViewerProps> = ({ src, className }) => {
  return (
    <div
      className={
        className ?? "relative h-full min-h-[360px] w-full overflow-hidden bg-ui-bg-subtle"
      }
      style={{
        maxHeight: className ? undefined : 560,
      }}
    >
      <ViewerErrorBoundary src={src}>
        <Canvas
          shadows
          className="h-full w-full"
          camera={{ position: [0, 0.15, 2.2], fov: 35 }}
          gl={{ antialias: true, outputColorSpace: "srgb" as any, toneMapping: THREE.ACESFilmicToneMapping }}
        >
          <Scene src={src} />
        </Canvas>
      </ViewerErrorBoundary>
    </div>
  )
}

export default Product3DViewer
