import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

type Props = {color:string; wheels:string; spoiler:boolean; skirt:boolean; suv:boolean; spin:boolean}
type Model = { paint: THREE.MeshPhysicalMaterial; rim: THREE.MeshStandardMaterial; spoiler: THREE.Group; skirts: THREE.Group; controls: OrbitControls }

// Original procedural model, not a licensed Honda/BMW/Hyundai CAD model.
export default function CarPreview(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const model = useRef<Model | null>(null)
  const latest = useRef(props)
  latest.current = props
  const [unavailable,setUnavailable] = useState(false)
  const {suv} = props

  useEffect(() => {
    const holder=host.current
    if(!holder)return
    let renderer: THREE.WebGLRenderer
    try {renderer=new THREE.WebGLRenderer({antialias:true,alpha:false})}
    catch {setUnavailable(true);return}
    setUnavailable(false)
    const scene=new THREE.Scene()
    scene.background=new THREE.Color('#161d29')
    const camera=new THREE.PerspectiveCamera(36,1,.1,60)
    camera.position.set(7,3.65,6.6)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7))
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=THREE.PCFSoftShadowMap
    renderer.toneMapping=THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure=1.15
    holder.appendChild(renderer.domElement)
    const controls=new OrbitControls(camera,renderer.domElement)
    controls.target.set(0,.85,0)
    controls.enableDamping=true;controls.enablePan=false
    controls.minDistance=4;controls.maxDistance=12
    controls.maxPolarAngle=Math.PI/2-.05
    controls.autoRotateSpeed=.85;controls.update()
    const pmrem=new THREE.PMREMGenerator(renderer)
    const environment=new RoomEnvironment()
    const env=pmrem.fromScene(environment,.05)
    scene.environment=env.texture;environment.dispose()
    const hemi=new THREE.HemisphereLight(0xc8dcff,0x44414a,2.2);scene.add(hemi)
    const key=new THREE.DirectionalLight(0xffffff,3.7);key.position.set(3,8,5);key.castShadow=true
    key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-5;key.shadow.camera.right=5;key.shadow.camera.top=5;key.shadow.camera.bottom=-5;key.shadow.bias=-.0003;scene.add(key)
    const fill=new THREE.DirectionalLight(0x9fbfff,2.1);fill.position.set(-5,4,-4);scene.add(fill)
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x242e3b,roughness:.72,metalness:.1}))
    floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
    const platform=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.4,.07,80),new THREE.MeshStandardMaterial({color:0x303b4b,roughness:.55,metalness:.2}))
    platform.position.y=.035;platform.receiveShadow=true;scene.add(platform)
    const car=new THREE.Group();car.position.y=.07;scene.add(car)
    const paint=new THREE.MeshPhysicalMaterial({color:latest.current.color,metalness:.7,roughness:.26,clearcoat:1,clearcoatRoughness:.15})
    const glass=new THREE.MeshPhysicalMaterial({color:0x17232d,metalness:.38,roughness:.14,clearcoat:1,clearcoatRoughness:.09})
    const dark=new THREE.MeshStandardMaterial({color:0x15161a,roughness:.45,metalness:.3})
    const rubber=new THREE.MeshStandardMaterial({color:0x101113,roughness:.92})
    const rim=new THREE.MeshStandardMaterial({color:0xc5cbd5,metalness:.9,roughness:.24})
    const brake=new THREE.MeshStandardMaterial({color:0x4c535f,metalness:.8,roughness:.45})
    const headlight=new THREE.MeshStandardMaterial({color:0xe6f4ff,emissive:0xbddcff,emissiveIntensity:.75,metalness:.32,roughness:.22})
    const redlight=new THREE.MeshStandardMaterial({color:0xc62235,emissive:0x9b1525,emissiveIntensity:.7,roughness:.26})
    function mesh(geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0,parent:THREE.Group=car){
      const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
    }
    function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material,parent=car){
      return mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent)
    }
    function shapeMesh(shape:THREE.Shape,depth:number,bevel:number,mat:THREE.Material,z=0,parent=car){
      const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,steps:1,curveSegments:24})
      g.translate(0,0,-depth/2);return mesh(g,mat,0,0,z,parent)
    }
    const height=suv ? .17 : 0
    // Side outline with open wheel arches, rounded shoulders and bonnet.
    const body=new THREE.Shape()
    body.moveTo(-2.16,.31+height);body.lineTo(-1.84,.31+height)
    body.bezierCurveTo(-1.84,1.02+height,-.95,1.02+height,-.95,.31+height)
    body.lineTo(.95,.31+height)
    body.bezierCurveTo(.95,1.02+height,1.84,1.02+height,1.84,.31+height)
    body.lineTo(2.17,.31+height);body.quadraticCurveTo(2.26,.44+height,2.23,.77+height)
    body.quadraticCurveTo(2.19,.95+height,1.98,.99+height)
    body.lineTo(.88,1.12+height);body.lineTo(-1.18,1.13+height)
    body.quadraticCurveTo(-2.2,1.03+height,-2.21,.83+height)
    body.quadraticCurveTo(-2.26,.53+height,-2.16,.31+height)
    shapeMesh(body,1.53,.10,paint)

    const cabin=new THREE.Shape(),roof=suv?1.94:1.72
    cabin.moveTo(-1.28,1.11+height);cabin.lineTo(-.76,roof-.08);cabin.quadraticCurveTo(-.60,roof,-.40,roof)
    cabin.lineTo(.30,roof);cabin.quadraticCurveTo(.53,roof,.64,roof-.13)
    cabin.lineTo(1.03,1.12+height);cabin.closePath()
    shapeMesh(cabin,1.27,.07,paint)
    // Wrap-around cabin glazing on the two visible sides and windscreen planes.
    const sideWindow=(side:number)=>{
      const rear=new THREE.Shape();rear.moveTo(-1.14,1.19+height);rear.lineTo(-.70,roof-.10);rear.lineTo(-.28,roof-.10);rear.lineTo(-.28,1.19+height);rear.closePath()
      const front=new THREE.Shape();front.moveTo(-.18,1.19+height);front.lineTo(-.18,roof-.10);front.lineTo(.34,roof-.10);front.lineTo(.86,1.19+height);front.closePath()
      shapeMesh(rear,.024,.02,glass,side*.706);shapeMesh(front,.024,.02,glass,side*.706)
      box(-.25,1.25+height,side*.895,.25,.023,.022,dark)
      box(.58,1.25+height,side*.895,.24,.023,.022,dark)
      box(.77,1.31+height,side*.91,.21,.13,.22,paint)
      // fine door-seam lines
      const points=[new THREE.Vector3(-.25,1.10+height,side*.872),new THREE.Vector3(-.31,.67+height,side*.872),new THREE.Vector3(-.28,.43+height,side*.872)]
      car.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x251d28,transparent:true,opacity:.7})))
    }
    sideWindow(1);sideWindow(-1)
    const wind=box(.70,(roof+1.14+height)/2,0,.64,.025,1.25,glass);wind.rotation.z=-Math.atan2(roof-1.14-height,.64)
    const back=box(-.98,(roof+1.17+height)/2,0,.61,.025,1.22,glass);back.rotation.z=Math.atan2(roof-1.17-height,.61)
    // Bumpers, intake, headlamps, red tail lamps.
    box(2.22,.52+height,0,.09,.24,1.12,dark)
    for(const z of [-.60,.60]){
      box(2.18,.85+height,z,.10,.14,.34,headlight)
      box(-2.19,.83+height,z,.1,.17,.38,redlight)
    }
    box(2.23,.77+height,0,.08,.11,.69,dark)
    box(-2.20,.55+height,0,.06,.15,.93,dark)
    // Wheel assemblies with brake discs, rims and individual spokes.
    for(const x of [-1.40,1.40])for(const side of [-1,1]){
      const z=side*.82;const radius=suv ? .48 : .39;const y=radius
      const tire=mesh(new THREE.CylinderGeometry(radius,radius,.29,48),rubber,x,y,z);tire.rotation.x=Math.PI/2
      const hub=mesh(new THREE.CylinderGeometry(.29,.29,.31,40),brake,x,y,z);hub.rotation.x=Math.PI/2
      const face=z+side*.169
      const ring=mesh(new THREE.TorusGeometry(.272,.022,10,40),rim,x,y,face)
      ring.rotation.y=0
      const disk=mesh(new THREE.CylinderGeometry(.085,.085,.04,32),rim,x,y,face);disk.rotation.x=Math.PI/2
      for(let i=0;i<10;i++){
        const a=i/10*Math.PI*2
        const spoke=box(x+Math.cos(a)*.155,y+Math.sin(a)*.155,face,.20,.027,.027,rim)
        spoke.rotation.z=a
      }
    }
    const spoiler=new THREE.Group();car.add(spoiler)
    box(-1.98,1.16+height,0,.22,.07,1.46,dark,spoiler)
    box(-1.97,1.10+height,-.49,.11,.09,.10,dark,spoiler)
    box(-1.97,1.10+height,.49,.11,.09,.10,dark,spoiler)
    const skirts=new THREE.Group();car.add(skirts)
    for(const side of [-1,1])box(0,.32+height,side*.865,1.76,.12,.14,dark,skirts)
    model.current={paint,rim,spoiler,skirts,controls}
    function sync(p:Props){paint.color.set(p.color);rim.color.set(p.wheels==='dark'?'#3c434e':'#c5cbd5');spoiler.visible=p.spoiler;skirts.visible=p.skirt;controls.autoRotate=p.spin}
    sync(latest.current)
    const resize=()=>{const w=holder.clientWidth,h=holder.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}}
    const observer=new ResizeObserver(resize);observer.observe(holder);resize()
    let frame=0
    const tick=()=>{frame=requestAnimationFrame(tick);controls.update();renderer.render(scene,camera)};tick()
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();controls.dispose();model.current=null
      scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose())}})
      env.dispose();pmrem.dispose();renderer.dispose();renderer.domElement.remove()
    }
  },[suv])

  useEffect(()=>{
    const m=model.current;if(!m)return
    m.paint.color.set(props.color);m.rim.color.set(props.wheels==='dark'?'#3c434e':'#c5cbd5');m.spoiler.visible=props.spoiler;m.skirts.visible=props.skirt;m.controls.autoRotate=props.spin
  },[props.color,props.wheels,props.spoiler,props.skirt,props.spin])
  return <div className="car-preview" ref={host}>{unavailable&&<p className="preview-error">WebGL kullanılamıyor. Renk ve maliyet seçenekleri yine çalışır.</p>}</div>
}
