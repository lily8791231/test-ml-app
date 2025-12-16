import React, { useState } from "react";
import { Layout, Menu, Tabs, Card, Row, Col, Statistic, Button, Table, InputNumber, message ,Space } from "antd";
const { Header, Sider, Content } = Layout;

function App() {
  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider width={200} theme="light">
        <Menu
          mode="inline"
          defaultSelectedKeys={["workflow"]}
          style={{ height: "100%", borderRight: 0 }}
          items={[
            { key: "workflow", label: "操作流程" },
            { key: "docs", label: "帮助说明" },
            { key: "settings", label: "系统设置" },
          ]}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            background: "#fff",
            padding: "0 24px",
            fontSize: 20,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
          }}
        >
          📊 React + AntD 小型数据分析仪表板
        </Header>

        <Content style={{ margin: "24px", background: "#fff", padding: 24 }}>
          <Tabs
            defaultActiveKey="1"
            items={[
              { key: "1", label: "Step 1 数据", children: <Step1Data /> },
              { key: "2", label: "Step 2 模型", children: <Step2Model /> },
              { key: "3", label: "Step 3 预测", children: <Step3Predict /> },
            ]}
          />
        </Content>
      </Layout>
    </Layout>
  );
}

export default App;



/* ------------------------------------------
   Step 1 - 数据上传 + 查看全部数据
--------------------------------------------- */
const Step1Data = () => {
  const [preview, setPreview] = useState([]);
  const [rowCount, setRowCount] = useState(0);

  // 从后端加载“当前 df”的预览
  const loadData = async () => {
    try {
      const res = await fetch("http://localhost:8000/data");
      const json = await res.json();

      setPreview(json.preview || []);
      setRowCount(json.rows || 0);

      message.success("已加载后端当前数据！");
    } catch (err) {
      console.error(err);
      message.error("加载数据失败，请检查后端是否启动。");
    }
  };

  // 上传 CSV，并让后端用它覆盖 df
  const uploadCSV = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const form = new FormData();
    form.append("file", file);

    try {
      const res = await fetch("http://localhost:8000/upload", {
        method: "POST",
        body: form,
      });
      const json = await res.json();

      // 不强依赖 status 的具体值，只要 200 就当成功
      if (!res.ok) {
        message.error("上传失败");
        return;
      }

      message.success(`上传成功！共有 ${json.rows ?? "未知"} 行数据`);

      // 关键：立刻重新从 /data 拉一次，确保看到的是“真实最新 df”
      await loadData();
    } catch (err) {
      console.error(err);
      message.error("上传过程中出错，请检查后端。");
    }
  };

  return (
    <>
      <Row gutter={16}>
        {/* 左边卡片：上传 + 样本数量显示（真实 rowCount） */}
        <Col span={12}>
          <Card title="📈 趋势分析 / 数据概况">
            <Statistic title="样本数量（当前 df）" value={rowCount} />
            <div style={{ marginTop: 16 }}>
              <input type="file" accept=".csv" onChange={uploadCSV} />
            </div>
          </Card>
        </Col>

        {/* 右边卡片：查看全部数据（当前 df 的预览） */}
        <Col span={12}>
          <Card title="📜 历史数据">
            <p>点击下面按钮，从后端读取当前数据表。</p>
            <Button type="primary" onClick={loadData}>
              查看全部数据
            </Button>
          </Card>
        </Col>
      </Row>

      {/* 底部数据预览表格 */}
      <Card style={{ marginTop: 24 }} title="📌 数据预览（前 20 行）">
        <Table
          dataSource={preview}
          rowKey={(_, idx) => idx}
          columns={
            preview[0]
              ? Object.keys(preview[0]).map((col) => ({
                  title: col,
                  dataIndex: col,
                }))
              : []
          }
        />
      </Card>
    </>
  );
};


/* ------------------------------------------
   Step 2 - 模型训练
--------------------------------------------- */
const Step2Model = () => {
  const [metrics, setMetrics] = useState(null);

  const trainModel = async () => {
    const res = await fetch("http://localhost:8000/train", { method: "POST" });
    const json = await res.json();

    if (json.error) return message.error(json.error);

    setMetrics(json);
    message.success("模型训练成功！");
  };

  return (
    <Card title="⚙️ 模型设置">
      <p>点击下方按钮，在后端使用 LinearRegression 训练模型</p>
      <Button type="primary" onClick={trainModel}>
        开始训练模型
      </Button>

      {metrics && (
        <Card style={{ marginTop: 20 }}>
          <p>RMSE：{metrics.rmse}</p>
          <p>MAE：{metrics.mae}</p>
        </Card>
      )}
    </Card>
  );
};



/* ------------------------------------------
   Step 3 - 预测
--------------------------------------------- */
const Step3Predict = () => {
  const [area, setArea] = useState(100);
  const [rooms, setRooms] = useState(3);
  const [age, setAge] = useState(10);
  const [result, setResult] = useState(null);

  const predict = async () => {
    const body = { area, rooms, age };

    const res = await fetch("http://localhost:8000/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const json = await res.json();
    if (json.error) return message.error(json.error);

    setResult(json.prediction);
    message.success("预测成功！");
  };

  const downloadReport = async () => {
    if (!result) {
      message.error("必须先进行预测！");
      return;
    }

    const url = new URL("http://localhost:8000/generate-report");
    url.searchParams.append("area", area);
    url.searchParams.append("rooms", rooms);
    url.searchParams.append("age", age);
    url.searchParams.append("prediction", result);

    window.open(url.toString(), "_blank");
  };

  return (
    <Card title="📊 预测结果">
      <Space size="large" style={{ width: "100%" }}>
        <div>
          <p>面积：</p>
          <InputNumber value={area} onChange={setArea} style={{ width: "100%" }} />
        </div>

        <div>
          <p>房间数：</p>
          <InputNumber value={rooms} onChange={setRooms} style={{ width: "100%" }} />
        </div>

        <div>
          <p>房龄：</p>
          <InputNumber value={age} onChange={setAge} style={{ width: "100%" }} />
        </div>

        <Button type="primary" onClick={predict}>
          开始预测
        </Button>

        {result && (
          <Card>
            <Statistic title="预测价格（万元）" value={result} precision={2} />
          </Card>
        )}

        <Button onClick={downloadReport}>
          下载预测报告
        </Button>

      </Space>
    </Card>
  );

};
