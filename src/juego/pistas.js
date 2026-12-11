// Pistas del sabio (modo aventura, prácticas de 1.º): orientan sin dar ningún resultado.
// Se editan acá; la clave es el id de la actividad y el del ítem.
export const PISTAS = {
  '1A-c1-practica': {
    '1a': 'Mirá si las dos raíces del producto se pueden juntar en una sola. Después resolvé los paréntesis, y la potencia y la división antes de sumar.',
    '1b': 'Separá en términos. Dentro del primer paréntesis va primero la multiplicación. Y recordá cuánto vale un número elevado a la cero.',
    '2a': 'Descomponé cada número en factores primos. Para el M.C.M. van los factores comunes y no comunes con el mayor exponente; para el D.C.M., solo los comunes con el menor.',
    '2b': 'Primero factorizá los tres números. Un factor es común solo si aparece en los tres.',
    '3a': 'Dividir por una fracción es multiplicar por su inversa. La raíz de una fracción se calcula arriba y abajo. Para sumar y restar, buscá un denominador común.',
    '3b': 'Resolvé el paréntesis antes de elevar al cuadrado. La raíz se aplica al numerador y al denominador, y revisá qué pasa con el exponente cero.',
    '4': 'Las bolsas tienen que ser iguales y no puede sobrar nada, y además querés la mayor cantidad posible. ¿Eso es un múltiplo o un divisor de las dos cantidades?',
  },
  '1A-c2-practica': {
    '1a': 'Primero los dos paréntesis, después la multiplicación y al final las sumas y restas de izquierda a derecha. Cuidá el lugar de la coma.',
    '1b': 'Las potencias van antes que la multiplicación. Al elevar un decimal al cuadrado, contá cuántas cifras decimales quedan.',
    '2': 'Calculá primero cuánto costaría sin descuento. El porcentaje se calcula sobre ese total y después se resta.',
    '3a': 'Con más mangueras, ¿tarda más o menos? Pensá qué se mantiene igual al multiplicar la cantidad de mangueras por el tiempo.',
    '3b1': 'Preguntate cuál de las dos cantidades elegís vos y cuál cambia como consecuencia de esa elección.',
    '3b2': 'Hacé la prueba en la tabla: ¿lo que se mantiene constante es el cociente o el producto entre las dos variables?',
    '3c': 'Cada columna de la tabla es un punto: la cantidad de mangueras va en el eje horizontal y el tiempo en el vertical.',
    '4a': 'Multiplicá por separado grados, minutos y segundos, y después sumá. Cada 60 segundos forman 1 minuto y cada 60 minutos, 1 grado.',
    '4b': 'Recordá cuánto mide un ángulo llano. Resolvé cada parte por separado y al final pasá los segundos y minutos que sobren.',
    '5a': 'Contá cuántas veces aparece cada deporte. La frecuencia relativa compara ese número con el total de datos. Controlá que las absolutas sumen el total.',
    '5b': 'La moda no es un cálculo: es el valor que más se repite.',
    '5c': 'La altura de cada barra es la frecuencia absoluta que anotaste en la tabla.',
    '5d': 'El círculo completo representa a todos los datos. Averiguá cuántos grados le tocan a un solo dato.',
  },
}

export const pistaDe = (activityId, itemId) => PISTAS[activityId]?.[itemId]
