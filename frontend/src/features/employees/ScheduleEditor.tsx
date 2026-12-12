'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useUpdateBarberSchedulesMutation } from '@/features/employees/employeesApi';
import type { BarberScheduleItem } from '@/features/employees/employees.types';
import { parseApiError } from '../../lib/redux/baseQuery';

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
const DAY_LABELS: Record<number, string> = {
  0: 'Domingo',
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
};

const timeSchema = z.string().regex(TIME_REGEX, 'Formato HH:mm');

const daySchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    startTime: timeSchema,
    endTime: timeSchema,
    isWorking: z.boolean(),
  })
  .superRefine((day, ctx) => {
    if (day.isWorking && day.endTime <= day.startTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endTime'],
        message: 'Debe ser posterior a la entrada',
      });
    }
  });

const scheduleFormSchema = z.object({
  schedules: z.array(daySchema).length(7),
});

type ScheduleFormValues = z.infer<typeof scheduleFormSchema>;

const normalizeTime = (value: string): string => value.slice(0, 5);

const buildDefaults = (schedules: BarberScheduleItem[]): ScheduleFormValues => ({
  schedules: DAY_ORDER.map((dayOfWeek) => {
    const existing = schedules.find((item) => item.dayOfWeek === dayOfWeek);
    if (existing) {
      return {
        dayOfWeek,
        startTime: normalizeTime(existing.startTime),
        endTime: normalizeTime(existing.endTime),
        isWorking: existing.isWorking,
      };
    }
    return {
      dayOfWeek,
      startTime: '09:00',
      endTime: '18:00',
      isWorking: dayOfWeek >= 1 && dayOfWeek <= 5,
    };
  }),
});

interface ScheduleEditorProps {
  barberProfileId: string;
  title: string;
  schedules: BarberScheduleItem[];
  onSaved?: () => void;
}

export function ScheduleEditor({ barberProfileId, title, schedules, onSaved }: ScheduleEditorProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState<boolean>(false);
  const [updateSchedules, { isLoading }] = useUpdateBarberSchedulesMutation();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleFormSchema),
    defaultValues: buildDefaults(schedules),
  });

  const watched = useWatch({ control, name: 'schedules' });

  useEffect(() => {
    reset(buildDefaults(schedules));
  }, [schedules, reset]);

  const onSubmit = async (values: ScheduleFormValues): Promise<void> => {
    setServerError(null);
    setSaved(false);
    try {
      await updateSchedules({
        barberProfileId,
        body: {
          schedules: values.schedules.map(({ dayOfWeek, startTime, endTime, isWorking }) => ({
            dayOfWeek,
            startTime,
            endTime,
            isWorking,
          })),
        },
      }).unwrap();
      setSaved(true);
      onSaved?.();
    } catch (error: unknown) {
      const parsed = parseApiError(error);
      setServerError(parsed?.message ?? 'No se pudieron guardar los horarios. Intenta de nuevo.');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate aria-label={`Horario de ${title}`}>
      <Stack spacing={1}>
        {serverError && <Alert severity="error">{serverError}</Alert>}
        {saved && <Alert severity="success">Horario guardado</Alert>}
        <Typography variant="subtitle1" component="h3">
          Horario de {title}
        </Typography>
        <Divider />
        {DAY_ORDER.map((dayOfWeek, index) => {
          const label = DAY_LABELS[dayOfWeek] ?? '';
          const isWorking = watched?.[index]?.isWorking ?? false;
          const dayErrors = errors.schedules?.[index];

          return (
            <Box key={dayOfWeek}>
              <Stack
                role="group"
                    aria-label={label}
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    sx={{
                        py: 2,
                        alignItems: { sm: 'center' },
                    }}
              >
                <Controller
                  name={`schedules.${index}.isWorking`}
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      sx={{ minWidth: 150 }}
                      label={`${label} · Trabaja`}
                      control={
                        <Switch
                          checked={field.value}
                          onChange={(event) => field.onChange(event.target.checked)}
                        />
                      }
                    />
                  )}
                />
                <Controller
                  name={`schedules.${index}.startTime`}
                  control={control}
                  render={({ field }) => (
                    <TextField
                        {...field}
                        type="time"
                        size="small"
                        label="Entrada"
                        disabled={!isWorking}
                        slotProps={{
                            inputLabel: {
                            shrink: true,
                            },
                        }}
                        error={Boolean(dayErrors?.startTime)}
                        helperText={dayErrors?.startTime?.message}
                    />
                  )}
                />
                <Controller
                  name={`schedules.${index}.endTime`}
                  control={control}
                  render={({ field }) => (
                    <TextField
                        {...field}
                        type="time"
                        size="small"
                        label="Salida"
                        disabled={!isWorking}
                        slotProps={{
                            inputLabel: {
                            shrink: true,
                            },
                        }}
                        error={Boolean(dayErrors?.endTime)}
                        helperText={dayErrors?.endTime?.message}
                    />
                  )}
                />
              </Stack>
              <Divider />
            </Box>
          );
        })}
        <Stack direction="row" sx={{ pt: 1, justifyContent: 'flex-end' }}>
          <Button type="submit" variant="contained" disabled={isLoading}>
            {isLoading ? 'Guardando…' : 'Guardar horario'}
          </Button>
        </Stack>
      </Stack>
    </form>
  );
}