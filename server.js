const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

app.use(express.static('public'));

let players = {};

io.on('connection', (socket) => {
    console.log('새로운 플레이어 접속:', socket.id);

    // 새 플레이어 정보 생성 (랜덤 위치)
    players[socket.id] = {
        x: Math.random() * 10 - 5,
        y: 1, // 플레이어 키 높이
        z: Math.random() * 10 - 5,
        rotation: 0,
        chat: ""
    };

    // 현재 접속한 플레이어 목록을 접속자에게 전송
    socket.emit('currentPlayers', players);

    // 다른 플레이어들에게 새 플레이어 알림
    socket.broadcast.emit('newPlayer', {
        id: socket.id,
        player: players[socket.id]
    });

    // 플레이어 이동 수신 및 브로드캐스트
    socket.on('playerMovement', (movementData) => {
        if (players[socket.id]) {
            players[socket.id].x = movementData.x;
            players[socket.id].y = movementData.y;
            players[socket.id].z = movementData.z;
            players[socket.id].rotation = movementData.rotation;
            
            // 나를 제외한 모두에게 내 위치 알림
            socket.broadcast.emit('playerMoved', {
                id: socket.id,
                x: players[socket.id].x,
                y: players[socket.id].y,
                z: players[socket.id].z,
                rotation: players[socket.id].rotation
            });
        }
    });

    // 채팅 메시지 수신
    socket.on('chatMessage', (msg) => {
        if (players[socket.id]) {
            players[socket.id].chat = msg;
            io.emit('chatUpdate', { id: socket.id, msg: msg });
            
            // 5초 후 채팅 말풍선 사라지게 하기 (선택 사항)
            setTimeout(() => {
                io.emit('chatUpdate', { id: socket.id, msg: "" });
            }, 5000);
        }
    });

    // 접속 종료 처리
    socket.on('disconnect', () => {
        console.log('플레이어 접속 종료:', socket.id);
        delete players[socket.id];
        io.emit('playerDisconnected', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log(`서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
});