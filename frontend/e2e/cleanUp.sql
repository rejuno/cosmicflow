-- Se o robô parou no meio, a reserva dele ficou ocupando vaga. Apaga só o que é dele
DELETE FROM bookings USING users
WHERE users.id = bookings.customer_id AND users.email LIKE 'robo-%@exemplo.com';
