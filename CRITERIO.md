# Criterio Técnico y Decisiones de Arquitectura

## 1. Golden Path para "tramites-api"

- **Qué incluye:** plantilla de repositorio con Trunk-Based Development con rama "main" protegida, Dockerfile multi-stage con usuario no-root, workflows reutilizables de GitHub Actions, módulo base de Terraform y smoke test automático a la ruta "/health".

- **Qué queda fuera a propósito:** clústeres de GKE, arquitecturas multi-región, bases de datos personalizadas o integraciones de red híbrida; esos casos pasan por revisión de arquitectura junto al equipo de SRE.

- **Cómo medir adopción:** porcentaje de nuevos servicios creados desde la plantilla, reducción de tickets manuales hacia DevOps.

## 2. Conectividad segura: GCP + AWS + On-Premise (SOAP)
Para conectar Cloud Run con un servicio en AWS y un sistema legado SOAP on-premise sin exponer ninguno a internet público:

- **Arquitectura recomendada:** habilitar un **Serverless VPC Access Connector** en GCP para enrutar el tráfico privado de Cloud Run hacia una **VPN con túneles IPsec redundantes** que conecte la VPC de GCP con un Transit Gateway/Virtual Private Gateway en AWS y con el firewall perimetral on-premise.

- **Protección de capa de aplicación:** colocar un proxy/API Gateway interno frente al servidor SOAP legado para traducir/validar peticiones y exigir autenticación mtls o tokens de corta duración entre servicios, con reglas de firewall de admisión de trafico por IP y puerto.

- **Costo y riesgo:** una HA VPN tiene un costo mensual bajo y se aprovisiona rapido. **Descarté Cloud Interconnect dedicado** porque el costo fijo y el tiempo de implementación no se justifican para el volumen inicial de consultas de esta solución, si seria para un mayor volumen de transacciones. 

También **descarté exponer el SOAP con IPs públicas y allowlists**, ya que amplía la superficie de ataque y es delicada ante cambios de IP.

## 3. Controles para evitar gastar USD 2,000 en un fin de semana en Dev
En lugar de depender únicamente de correos de alerta que es complicado que se lean un sábado por la madrugada o tarde noche, aplicaría 3 capas de control:

1. **Límites en cómputo:** "min_instances = 0" y "max_instances" acotado en Cloud Run para que un bucle infinito o prueba de carga descontrolada no escale a cientos de contenedores.

2. **FinOps preventivo en PRs:** Integraría **Infracost** en el "ci.yml" para estimar el impacto mensual en cada Pull Request antes de ejecutar "terraform apply" y bloquear recursos sobredimensionados.

3. **Detección de drift y apagado programado:** mantener el workflow programado de detección de drift con SA de solo lectura para detectar cambios manuales de CPU/RAM o escalado en consola, y usar Cloud Scheduler para apagar servicios no esenciales fuera del horario laboral.
