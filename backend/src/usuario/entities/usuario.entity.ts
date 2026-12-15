import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id_usuario!: string;

  // Cada persona puede tener un solo usuario
  @Column({ type: 'uuid', unique: true })
  id_persona!: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  username!: string;

  // select: false evita que el hash salga en las consultas
  @Column({ type: 'varchar', length: 255, select: false })
  password_hash!: string;

  @Column({ type: 'boolean', default: true })
  estado!: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  fecha_creacion!: Date;

  // Lab 04: la cuenta solo puede iniciar sesion tras verificar el correo (OTP)
  @Column({ type: 'boolean', default: false })
  correo_verificado!: boolean;
}
